import {
  AwsDataStoreRemovalPolicy,
  awsNamingUtils,
  getLocalServiceAccountInfo,
  qpqConfigAwsUtils,
  resolveAwsServiceAccountInfo,
} from '@qpqjs/config-aws';
import {
  CrossModuleOwner,
  QPQConfig,
  qpqCoreUtils,
  UserDirectoryMfaMode,
  UserDirectoryMfaSecondFactor,
  UserDirectoryQPQConfigSetting,
} from '@qpqjs/core';

import { aws_cognito, aws_iam, aws_kms, aws_route53, aws_route53_targets } from 'aws-cdk-lib';
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';

import * as qpqDeployAwsUtils from '../../../../utils';
import { lookupHostedZone, resolveDeployPrimaryHost, resolveHostedZoneForHost } from '../../../../utils/domain';
import { toRemovalPolicy } from '../../../../utils/toRemovalPolicy';
import { QpqConstructBlock, QpqConstructBlockProps } from '../../../base/QpqConstructBlock';
import { QpqServiceRole } from '../../../base/QpqServiceRole';
import { lookupDomainCertificate } from '../../../basic/DomainCertificateLookup';
import { Function } from '../../../basic/Function';
import { LambdaLayers } from '../../../basic/LambdaLayers';

/**
 * Makes every trigger lambda under `scope`, and the policies holding their grants, depend on the role
 * resource itself, not the whole role construct: the role's default policy grants on the pool, so depending on that would be a cycle.
 */
const waitForServiceRole = (scope: Construct, serviceRole: aws_iam.IRole, qpqConfig: QPQConfig) => {
  const roleResource = serviceRole.node.defaultChild;
  if (!(roleResource instanceof aws_iam.CfnRole)) {
    return;
  }

  scope.node
    .findAll()
    .filter((child): child is cdk.aws_lambda.CfnFunction => child instanceof cdk.aws_lambda.CfnFunction)
    .forEach((lambdaFunction) => lambdaFunction.addDependency(roleResource));

  QpqServiceRole.of(scope, qpqConfig).waitForRole(roleResource);
};

export type QpqInfCoreUserDirectoryConstructProps = {
  userDirectoryConfig: UserDirectoryQPQConfigSetting;

  /**
   * The service role created in this same stack, which the pool's trigger lambdas run as. The
   * lambdas and their grants reach it by name, which tells CloudFormation nothing, so on a stack's first deploy it
   * could create either before the role and fail ("The role defined for the function cannot be
   * assumed by Lambda"). Given here, every trigger lambda and its grants wait for the role.
   */
  serviceRole?: aws_iam.IRole;
} & QpqConstructBlockProps;

const mapMfaMode = (mode: UserDirectoryMfaMode): aws_cognito.Mfa => {
  switch (mode) {
    case UserDirectoryMfaMode.required:
      return aws_cognito.Mfa.REQUIRED;
    case UserDirectoryMfaMode.optional:
      return aws_cognito.Mfa.OPTIONAL;
    case UserDirectoryMfaMode.off:
    default:
      return aws_cognito.Mfa.OFF;
  }
};

// The identity tags applyEnvironmentTags stamps on the owner's resources, with each
// field falling back to this deployment's when the owner does not override it.
const getOwnerResourceTagConditions = (qpqConfig: QPQConfig, owner?: CrossModuleOwner): Record<string, string> => {
  const { application, module, environment, feature } = qpqCoreUtils.resolveOwnerDeploymentContext(qpqConfig, owner);

  return {
    'aws:ResourceTag/application': application,
    'aws:ResourceTag/module': module,
    'aws:ResourceTag/environment': environment,
    ...(feature ? { 'aws:ResourceTag/feature': feature } : {}),
  };
};

export class QpqInfCoreUserDirectoryConstruct extends QpqConstructBlock {
  public userPool: aws_cognito.IUserPool;

  static fromOtherStack(scope: Construct, id: string, qpqConfig: QPQConfig, userDirectoryName: string): QpqInfCoreUserDirectoryConstruct {
    const userPoolId = qpqDeployAwsUtils.importStackValue(awsNamingUtils.getCFExportNameUserPoolIdFromConfig(userDirectoryName, qpqConfig));

    class Import extends QpqConstructBlock {
      userPool = aws_cognito.UserPool.fromUserPoolId(this, 'pool-id', userPoolId);
    }

    return new Import(scope, id, { qpqConfig });
  }

  constructor(scope: Construct, id: string, props: QpqInfCoreUserDirectoryConstructProps) {
    super(scope, id, props);

    const userPoolName = this.resourceName(props.userDirectoryConfig.name);

    const dataStoreRemovalPolicy = qpqConfigAwsUtils.getAwsDataStoreRemovalPolicy(props.qpqConfig);

    const hasEmailTemplates =
      !!props.userDirectoryConfig.emailTemplates.resetPassword ||
      !!props.userDirectoryConfig.emailTemplates.resetPasswordAdmin ||
      !!props.userDirectoryConfig.emailTemplates.verifyEmail;

    if (props.userDirectoryConfig.emailSender && hasEmailTemplates) {
      throw new Error(
        `User directory [${props.userDirectoryConfig.name}] sets both emailSender and emailTemplates. A directory that sends its own emails never uses the templates, so remove one of them.`,
      );
    }

    // A directory that sends its own emails: the pool encrypts each code with this key and hands
    // it to the sender lambda, which is the only thing allowed to decrypt it.
    const customSenderKey = props.userDirectoryConfig.emailSender
      ? new aws_kms.Key(this, 'custom-sender-key', {
          description: `${userPoolName} email sender codes`,
          enableKeyRotation: true,
          removalPolicy: toRemovalPolicy(dataStoreRemovalPolicy),
        })
      : undefined;

    if (customSenderKey) {
      // The pool service encrypts with the key through a grant it creates for itself. The pool's own
      // ARN cannot be named here (the pool depends on the key), so the grant is held to this account.
      customSenderKey.addToResourcePolicy(
        new aws_iam.PolicyStatement({
          effect: aws_iam.Effect.ALLOW,
          principals: [new aws_iam.ServicePrincipal('cognito-idp.amazonaws.com')],
          actions: ['kms:CreateGrant', 'kms:Encrypt'],
          resources: ['*'],
          conditions: {
            StringEquals: { 'aws:SourceAccount': cdk.Stack.of(this).account },
          },
        }),
      );

      qpqDeployAwsUtils.applyEnvironmentTags(customSenderKey, props.qpqConfig);
    }

    // Cognito refuses to change a deployed pool's sign-in setup (signInAliases, signInCaseSensitive)
    // in place: the update fails and the stack rolls back. So a directory on the current setup uses
    // its own construct id, `pool`, and switching legacyPreferredUsernameEmail from true to false
    // creates a new, empty pool beside the old one, which is then kept or deleted by the data store
    // removal policy. `pool` is the id going forward. TODO: drop `user-pool` for version 1 of
    // quidproquo, with legacyPreferredUsernameEmail.
    const userPool = new aws_cognito.UserPool(this, props.userDirectoryConfig.legacyPreferredUsernameEmail ? 'user-pool' : 'pool', {
      customSenderKmsKey: customSenderKey,
      // Retain user pools by default (user accounts are unrecoverable); dev configs opt into
      // full teardown via defineAwsDataStoreRemovalPolicy(destroy). When retained, deletionProtection
      // also blocks deletes/replacements outright (RETAIN alone only orphans the pool).
      removalPolicy: toRemovalPolicy(dataStoreRemovalPolicy),
      deletionProtection: dataStoreRemovalPolicy === AwsDataStoreRemovalPolicy.retain,
      userPoolName: userPoolName,
      selfSignUpEnabled: props.userDirectoryConfig.selfSignUpEnabled,
      mfa: mapMfaMode(props.userDirectoryConfig.mfa.mode),
      // Derived from the config's enabled factors. Ignored by Cognito when mfa is OFF.
      mfaSecondFactor: {
        otp: (props.userDirectoryConfig.mfa.secondFactors ?? []).includes(UserDirectoryMfaSecondFactor.totp),
        sms: false,
      },
      passwordPolicy: {
        minLength: 12,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: true,
      },
      standardAttributes: {
        email: {
          required: true,
          mutable: true,
        },
        phoneNumber: {
          required: props.userDirectoryConfig.phoneRequired,
          mutable: true,
        },
      },
      autoVerify: {
        email: true,
        phone: props.userDirectoryConfig.phoneRequired,
      },
      // A directory not on the legacy email setup signs users in with their email or phone number
      // (whichever they have verified), matched without regard to case, and a changed email only
      // replaces the old one once verified. Phone is here so phone sign-in can be switched on later
      // (an SMS sender, phone verification and keepOriginal for phone, all changeable on a live
      // pool) without a new pool. Cognito takes signInAliases and signInCaseSensitive only when the
      // pool is created, which is why these pools have their own construct id (above).
      // TODO: drop the legacy branch for version 1 of quidproquo.
      ...(props.userDirectoryConfig.legacyPreferredUsernameEmail
        ? {}
        : {
            // Essentials is the lowest plan that lets the pre token generation trigger (below) add
            // claims to the access token. It can be changed on a live pool.
            featurePlan: aws_cognito.FeaturePlan.ESSENTIALS,
            signInAliases: { email: true, phone: true },
            signInCaseSensitive: false,
            keepOriginal: { email: true },
            // A phone sign-in alias makes CDK add an SMS role and SMS configuration, and Cognito
            // refuses a pool with SMS configured whose MFA is on without SMS as a second factor
            // ("Can't turn off SMS_MFA when SMS configuration is set"). Nothing sends SMS yet, so
            // the role is only made when the directory needs phone numbers verified. Switching phone
            // sign-in on later adds the SMS configuration, and with it SMS as an MFA factor.
            enableSmsRole: props.userDirectoryConfig.phoneRequired,
          }),
    });

    qpqDeployAwsUtils.applyEnvironmentTags(userPool, props.qpqConfig);

    this.userPool = userPool;

    // Trigger lambdas run story code, so they carry the same layers as the api functions.
    // Built on first use so a directory with no triggers publishes no layer versions.
    if (hasEmailTemplates) {
      const customMessageTrigger = new Function(this, 'csm-msg-trigger-func', {
        functionName: this.qpqResourceName(`${props.userDirectoryConfig.name}`, 'cm-trig'),
        handler: 'customMessageTriggerEvent_customMessage',

        qpqConfig: props.qpqConfig,

        environment: {
          userDirectoryName: props.userDirectoryConfig.name,
        },

        role: this.getServiceRole(),
      });

      userPool.addTrigger(aws_cognito.UserPoolOperation.CUSTOM_MESSAGE, customMessageTrigger.lambdaFunction);
    }

    // A directory that signs in by email or phone gives every user a generated username, so the email
    // goes on the access token as the display name (ACCESS_TOKEN_DISPLAY_NAME_CLAIM). A legacy
    // directory's username is already the email, so it has no trigger and stays on its plan.
    // TODO: always add it for version 1 of quidproquo, with legacyPreferredUsernameEmail gone.
    if (!props.userDirectoryConfig.legacyPreferredUsernameEmail) {
      const preTokenGenerationTrigger = new Function(this, 'pre-token-gen-func', {
        functionName: this.qpqResourceName(`${props.userDirectoryConfig.name}`, 'ptg-trig'),
        handler: 'customMessageTriggerEvent_preTokenGeneration',

        qpqConfig: props.qpqConfig,

        role: this.getServiceRole(),
      });

      userPool.addTrigger(
        aws_cognito.UserPoolOperation.PRE_TOKEN_GENERATION_CONFIG,
        preTokenGenerationTrigger.lambdaFunction,
        aws_cognito.LambdaVersion.V2_0,
      );
    }

    if (customSenderKey) {
      const customEmailSenderTrigger = new Function(this, 'csm-email-sender-func', {
        functionName: this.qpqResourceName(`${props.userDirectoryConfig.name}`, 'ces-trig'),
        handler: 'customMessageTriggerEvent_customEmailSender',

        qpqConfig: props.qpqConfig,

        environment: {
          userDirectoryName: props.userDirectoryConfig.name,
          customSenderKeyArn: customSenderKey.keyArn,
        },

        role: this.getServiceRole(),
      });

      customSenderKey.grantDecrypt(customEmailSenderTrigger.lambdaFunction);

      userPool.addTrigger(aws_cognito.UserPoolOperation.CUSTOM_EMAIL_SENDER, customEmailSenderTrigger.lambdaFunction);
    }

    if (props.userDirectoryConfig.customAuthRuntime) {
      const defAuthChallengeTrigger = new Function(this, 'def-auth-challenge', {
        functionName: this.qpqResourceName(`${props.userDirectoryConfig.name}`, 'cac-define'),
        handler: 'customMessageTriggerEvent_defineAuthChallenge',

        qpqConfig: props.qpqConfig,

        environment: {
          userDirectoryName: props.userDirectoryConfig.name,
        },

        role: this.getServiceRole(),
      });

      userPool.addTrigger(aws_cognito.UserPoolOperation.DEFINE_AUTH_CHALLENGE, defAuthChallengeTrigger.lambdaFunction);

      if (props.userDirectoryConfig.customAuthRuntime.createAuthChallenge) {
        const createAuthChallengeTrigger = new Function(this, 'create-auth-challenge', {
          functionName: this.qpqResourceName(`${props.userDirectoryConfig.name}`, 'cac-create'),
          handler: 'customMessageTriggerEvent_createAuthChallenge',

          qpqConfig: props.qpqConfig,

          environment: {
            userDirectoryName: props.userDirectoryConfig.name,
          },

          role: this.getServiceRole(),
        });
        userPool.addTrigger(aws_cognito.UserPoolOperation.CREATE_AUTH_CHALLENGE, createAuthChallengeTrigger.lambdaFunction);
      }

      if (props.userDirectoryConfig.customAuthRuntime.verifyAuthChallenge) {
        const verifyAuthChallengeTrigger = new Function(this, 'verify-auth-challenge', {
          functionName: this.qpqResourceName(`${props.userDirectoryConfig.name}`, 'cac-verify'),
          handler: 'customMessageTriggerEvent_verifyAuthChallenge',

          qpqConfig: props.qpqConfig,

          environment: {
            userDirectoryName: props.userDirectoryConfig.name,
          },

          role: this.getServiceRole(),
        });
        userPool.addTrigger(aws_cognito.UserPoolOperation.VERIFY_AUTH_CHALLENGE_RESPONSE, verifyAuthChallengeTrigger.lambdaFunction);
      }
    }

    qpqDeployAwsUtils.exportStackValue(
      this,
      awsNamingUtils.getCFExportNameUserPoolIdFromConfig(props.userDirectoryConfig.name, props.qpqConfig),
      this.userPool.userPoolId,
    );

    if (props.userDirectoryConfig.dnsRecord) {
      // A pool has one custom domain, so it lives on the primary root only. Cognito custom
      // domains use CloudFront under the hood, so the cert must be in us-east-1.
      const fullDomain = resolveDeployPrimaryHost(props.qpqConfig, { subdomain: props.userDirectoryConfig.dnsRecord.subdomain });
      const hostedZone = lookupHostedZone(this, resolveHostedZoneForHost(props.qpqConfig, fullDomain));
      const certificate = lookupDomainCertificate(this, 'us-east-1', props.qpqConfig, props.userDirectoryConfig.name);

      const userPoolDomain = new aws_cognito.UserPoolDomain(this, 'user-pool-domain', {
        userPool: this.userPool,

        // Full custom domain
        customDomain: {
          certificate,
          domainName: fullDomain,
        },
      });

      new aws_route53.ARecord(this, 'CognitoDomainAliasRecord', {
        zone: hostedZone,
        recordName: fullDomain,
        target: aws_route53.RecordTarget.fromAlias(new aws_route53_targets.UserPoolDomainTarget(userPoolDomain)),
      });
    }

    // Short-lived JWTs shrink the window in which a revoked session's still-valid access
    // token keeps working (access tokens are stateless, so RevokeToken/GlobalSignOut can't
    // kill them before they expire). Omitted → Cognito's default (60 min). Applied to both
    // the access and ID tokens so the ID token can't outlive the access token.
    const accessTokenValidityMinutes = props.userDirectoryConfig.accessTokenValidityMinutes;
    const tokenValidity = accessTokenValidityMinutes !== undefined ? cdk.Duration.minutes(accessTokenValidityMinutes) : undefined;

    const userPoolClient = new aws_cognito.UserPoolClient(this, 'user-pool-client', {
      userPoolClientName: this.qpqResourceName(props.userDirectoryConfig.name, 'upc'),
      userPool: this.userPool,
      generateSecret: true,
      authFlows: {
        adminUserPassword: true,
        custom: !!props.userDirectoryConfig.customAuthRuntime,
      },
      accessTokenValidity: tokenValidity,
      idTokenValidity: tokenValidity,
      // Unknown accounts answer like known ones, so forgot-password and login cannot enumerate users
      preventUserExistenceErrors: true,
    });

    qpqDeployAwsUtils.exportStackValue(
      this,
      awsNamingUtils.getCFExportNameUserPoolClientIdFromConfig(props.userDirectoryConfig.name, props.qpqConfig),
      userPoolClient.userPoolClientId,
    );

    if (props.serviceRole) {
      waitForServiceRole(this, props.serviceRole, props.qpqConfig);
    }
  }

  // Grants READ-ONLY Cognito actions on user directories this service merely
  // references (owned by another service): look a user up by attribute / by id
  // (askUserDirectoryGetUsersByAttribute, askUserDirectoryGetUserAttributesByUserId).
  // Any service that shows "who" needs this - e.g. the tenant registry adding a
  // member by email from a service that doesn't own the pool. Nothing that
  // mutates the pool: admin actions stay with the owner (below).
  //
  // Inf stacks deploy independently and never import each other's outputs, and a
  // pool id is AWS-generated, so the grant is on every pool in this account and
  // region narrowed to the owner's identity tags (applyEnvironmentTags stamps them
  // on the pool). Cognito has no resource policy, so a pool in another account
  // can't be granted this way - such directories are skipped (the call fails as
  // it does today).
  public static authorizeReadActionsForRole(role: aws_iam.IRole, referencedDirectoryConfigs: UserDirectoryQPQConfigSetting[], qpqConfig: QPQConfig) {
    const local = getLocalServiceAccountInfo(qpqConfig);
    const anyLocalUserPoolArn = `arn:aws:cognito-idp:${local.awsRegion}:${local.awsAccountId}:userpool/*`;

    referencedDirectoryConfigs
      .filter((userDirectoryConfig) => {
        const account = resolveAwsServiceAccountInfo(qpqConfig, userDirectoryConfig.owner);
        return account.awsAccountId === local.awsAccountId && account.awsRegion === local.awsRegion;
      })
      .forEach((userDirectoryConfig) => {
        role.addToPrincipalPolicy(
          new aws_iam.PolicyStatement({
            effect: aws_iam.Effect.ALLOW,
            actions: ['cognito-idp:ListUsers', 'cognito-idp:AdminGetUser'],
            resources: [anyLocalUserPoolArn],
            conditions: {
              StringEquals: getOwnerResourceTagConditions(qpqConfig, userDirectoryConfig.owner),
            },
          }),
        );
      });
  }

  // Grants admin Cognito actions for pools this service owns. Services that
  // only reference a foreign user directory get only the read grant above:
  // token validation runs against the pool's public JWKs over HTTPS and needs
  // no IAM. Call sites must pass only owned directories (see
  // `qpqCoreUtils.getOwnedUserDirectories`).
  public static authorizeAdminActionsForRole(
    role: aws_iam.IRole,
    userDirectoryConfigs: UserDirectoryQPQConfigSetting[],
    userDirectoryConstructs: QpqInfCoreUserDirectoryConstruct[],
    qpqConfig: QPQConfig,
  ) {
    if (userDirectoryConstructs.length > 0) {
      role.addToPrincipalPolicy(
        new aws_iam.PolicyStatement({
          effect: aws_iam.Effect.ALLOW,
          actions: [
            'cognito-idp:SignUp',
            'cognito-idp:AdminCreateUser',
            'cognito-idp:AdminInitiateAuth',
            'cognito-idp:AdminRespondToAuthChallenge',
            'cognito-idp:AdminAddUserToGroup',
            'cognito-idp:AdminDeleteUser',
            'cognito-idp:AdminUpdateUserAttributes',
            'cognito-idp:AdminDeleteUserAttributes',
            'cognito-idp:AdminSetUserPassword',

            'cognito-idp:ListUsers',
            'cognito-idp:GetUser',
            'cognito-idp:AdminGetUser',
            'cognito-idp:ListGroups',
            'cognito-idp:GetGroup',
            'cognito-idp:ListUserPools',
            'cognito-idp:DescribeUserPool',
            'cognito-idp:DescribeUserPoolClient',
          ],
          resources: userDirectoryConfigs.flatMap((userDirectoryConfig, index) => {
            const { awsRegion, awsAccountId } = resolveAwsServiceAccountInfo(qpqConfig, userDirectoryConfig.owner);

            const userpoolId = userDirectoryConstructs[index]?.userPool.userPoolId;
            if (userpoolId === undefined) {
              return [];
            }

            return `arn:aws:cognito-idp:${awsRegion}:${awsAccountId}:userpool/${userpoolId}`;
          }),
        }),
      );
    }
  }
}
