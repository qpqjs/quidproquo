import { defineAwsServiceAccountInfo } from '@qpqjs/config-aws';
import { defineUserDirectory, UserDirectoryMfaMode, UserDirectoryMfaSecondFactor } from '@qpqjs/core';
import { buildTestQpqConfig, createScratchBuildRoot, ScratchBuildRoot } from '@qpqjs/testing';

import { App, aws_iam, Stack } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import * as fs from 'fs';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { QpqInfCoreUserDirectoryConstruct } from './QpqInfCoreUserDirectoryConstruct';

// The log extension layer is produced by the aws package build; a synth in a unit test only needs a directory to package.
const extensionLayer = vi.hoisted(() => ({ path: '' }));
vi.mock('@qpqjs/actionprocessor-aws', async (importOriginal: any) => ({
  ...((await importOriginal()) as typeof import('@qpqjs/actionprocessor-aws')),
  getLogExtensionLayerPath: () => extensionLayer.path,
}));

const env = { account: '123456789012', region: 'ap-southeast-2' };

// A service ('ca') that references a user directory owned by another service ('auth')
// in the same account.
const referenced = defineUserDirectory('users', { legacyPreferredUsernameEmail: false, owner: { module: 'auth' } });
const qpqConfig = buildTestQpqConfig(
  [defineAwsServiceAccountInfo(env.account, env.region, [{ moduleName: 'auth', awsAccountId: env.account, awsRegion: env.region }]), referenced],
  { moduleName: 'ca' },
);

const SENDER_HANDLER = 'customMessageTriggerEvent_customEmailSender';
const PRE_TOKEN_GENERATION_HANDLER = 'customMessageTriggerEvent_preTokenGeneration';

// Trigger lambdas package a built handler directory, so a throwaway build root stands in for the real api build.
let scratch: ScratchBuildRoot;

beforeEach(() => {
  scratch = createScratchBuildRoot([SENDER_HANDLER, PRE_TOKEN_GENERATION_HANDLER], 'qpq-ud-');
  [SENDER_HANDLER, PRE_TOKEN_GENERATION_HANDLER].forEach((handler) =>
    fs.writeFileSync(path.join(scratch.configRoot, 'build', handler, 'index.js'), 'exports.handler = async () => {};'),
  );
  extensionLayer.path = scratch.extensionLayerPath;
});

afterEach(() => {
  scratch.remove();
});

// A directory owned by the service under test, synthed into its own stack.
const synthOwnDirectory = (userDirectoryConfig: ReturnType<typeof defineUserDirectory>) => {
  const ownConfig = buildTestQpqConfig([defineAwsServiceAccountInfo(env.account, env.region), userDirectoryConfig], {
    configRoot: scratch.configRoot,
  });
  const stack = new Stack(new App(), 'inf', { env });

  new QpqInfCoreUserDirectoryConstruct(stack, 'users', { qpqConfig: ownConfig, userDirectoryConfig });

  return Template.fromStack(stack);
};

const buildRole = () => {
  const stack = new Stack(new App(), 'test-svc', { env });
  const role = new aws_iam.Role(stack, 'role', { assumedBy: new aws_iam.ServicePrincipal('lambda.amazonaws.com') });
  return { stack, role };
};

describe('QpqInfCoreUserDirectoryConstruct.authorizeReadActionsForRole', () => {
  it('grants read-only user lookups on the owner-tagged pools in this account, with no cross-stack import', () => {
    const { stack, role } = buildRole();

    QpqInfCoreUserDirectoryConstruct.authorizeReadActionsForRole(role, [referenced], qpqConfig);

    Template.fromStack(stack).hasResourceProperties('AWS::IAM::Policy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Effect: 'Allow',
            Action: ['cognito-idp:ListUsers', 'cognito-idp:AdminGetUser'],
            Resource: `arn:aws:cognito-idp:${env.region}:${env.account}:userpool/*`,
            Condition: {
              StringEquals: {
                'aws:ResourceTag/application': 'test-app',
                'aws:ResourceTag/module': 'auth',
                'aws:ResourceTag/environment': 'development',
              },
            },
          }),
        ]),
      },
    });

    // Inf stacks deploy independently: the owner's pool export must never be a synth-time dependency.
    const json = JSON.stringify(Template.fromStack(stack).toJSON());
    expect(json).not.toContain('Fn::ImportValue');
    expect(json).not.toContain('AdminCreateUser');
  });

  it('skips a directory owned in another account (no cross-account Cognito grants)', () => {
    const { stack, role } = buildRole();
    const foreignConfig = buildTestQpqConfig(
      [
        defineAwsServiceAccountInfo(env.account, env.region, [{ moduleName: 'auth', awsAccountId: '999999999999', awsRegion: env.region }]),
        referenced,
      ],
      { moduleName: 'ca' },
    );

    QpqInfCoreUserDirectoryConstruct.authorizeReadActionsForRole(role, [referenced], foreignConfig);

    expect(Template.fromStack(stack).findResources('AWS::IAM::Policy')).toEqual({});
  });
});

// Security regression: the pool client hides whether an account exists. Without it, forgot-password answers
// UserNotFound for unknown emails and lets anyone enumerate accounts.
describe('QpqInfCoreUserDirectoryConstruct user pool client', () => {
  it('prevents user existence errors on the app client', () => {
    synthOwnDirectory(defineUserDirectory('users', { legacyPreferredUsernameEmail: false })).hasResourceProperties('AWS::Cognito::UserPoolClient', {
      PreventUserExistenceErrors: 'ENABLED',
    });
  });
});

// A directory off the legacy email setup signs in by email and keeps the old email until a new one is verified.
// A legacy one must keep the pool exactly as first deployed, or Cognito replaces the pool and its users.
describe('QpqInfCoreUserDirectoryConstruct legacyPreferredUsernameEmail', () => {
  const synthPool = (legacyPreferredUsernameEmail: boolean) => synthOwnDirectory(defineUserDirectory('users', { legacyPreferredUsernameEmail }));

  it('signs in by email or phone, ignoring case, and keeps the original email until the new one is verified when false', () => {
    synthPool(false).hasResourceProperties('AWS::Cognito::UserPool', {
      UsernameAttributes: ['email', 'phone_number'],
      UsernameConfiguration: { CaseSensitive: false },
      UserAttributeUpdateSettings: { AttributesRequireVerificationBeforeUpdate: ['email'] },
    });
  });

  it('puts the pool on the Essentials plan with a version 2 pre token generation trigger when false', () => {
    const template = synthPool(false);

    template.hasResourceProperties('AWS::Cognito::UserPool', {
      UserPoolTier: 'ESSENTIALS',
      LambdaConfig: { PreTokenGenerationConfig: { LambdaVersion: 'V2_0', LambdaArn: Match.anyValue() } },
    });
    template.hasResourceProperties('AWS::Lambda::Function', { Handler: Match.stringLikeRegexp(PRE_TOKEN_GENERATION_HANDLER) });
  });

  // Cognito refuses an in-place change to a deployed pool's sign-in setup, so the two setups must be
  // different resources: switching a directory to false then deploys a new pool instead of failing.
  // Cognito refuses to create a pool with SMS configured and MFA on without SMS as a factor, and a
  // phone sign-in alias alone makes CDK add that SMS configuration.
  it('gives a false pool with MFA on no SMS configuration, so Cognito accepts it', () => {
    const pool = Object.values(
      synthOwnDirectory(
        defineUserDirectory('users', {
          legacyPreferredUsernameEmail: false,
          mfa: { mode: UserDirectoryMfaMode.required, secondFactors: [UserDirectoryMfaSecondFactor.totp] },
        }),
      ).findResources('AWS::Cognito::UserPool'),
    )[0];

    expect(pool?.Properties.MfaConfiguration).toBe('ON');
    expect(pool?.Properties.SmsConfiguration).toBeUndefined();
  });

  it('gives a false pool the construct id pool and a legacy pool the construct id user-pool', () => {
    const userPoolLogicalIds = (legacyPreferredUsernameEmail: boolean) =>
      Object.keys(synthPool(legacyPreferredUsernameEmail).findResources('AWS::Cognito::UserPool'));

    expect(userPoolLogicalIds(false)).toEqual([expect.stringMatching(/^userspool[0-9A-F]{8}$/)]);
    expect(userPoolLogicalIds(true)).toEqual([expect.stringMatching(/^usersuserpool[0-9A-F]{8}$/)]);
  });

  it('leaves the plan and the pre token generation trigger off the pool when true', () => {
    const template = synthPool(true);

    template.hasResourceProperties('AWS::Cognito::UserPool', { UserPoolTier: Match.absent(), LambdaConfig: Match.absent() });
    expect(JSON.stringify(template.toJSON())).not.toContain(PRE_TOKEN_GENERATION_HANDLER);
  });

  it('leaves the sign-in and email update settings off the pool when true', () => {
    synthPool(true).hasResourceProperties('AWS::Cognito::UserPool', {
      UsernameAttributes: Match.absent(),
      AliasAttributes: Match.absent(),
      UsernameConfiguration: Match.absent(),
      UserAttributeUpdateSettings: Match.absent(),
    });
  });
});

describe('QpqInfCoreUserDirectoryConstruct email sender', () => {
  const synth = synthOwnDirectory;

  it('gives the pool a sender key and hands its emails to the sender lambda', () => {
    const template = synth(defineUserDirectory('users', { legacyPreferredUsernameEmail: false, emailSender: '/entry/email::sendEmail' }));

    template.resourceCountIs('AWS::KMS::Key', 1);
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      LambdaConfig: {
        KMSKeyID: Match.anyValue(),
        CustomEmailSender: { LambdaArn: Match.anyValue(), LambdaVersion: 'V1_0' },
      },
    });
    template.hasResourceProperties('AWS::Lambda::Function', {
      Environment: { Variables: Match.objectLike({ userDirectoryName: 'users', customSenderKeyArn: Match.anyValue() }) },
    });
  });

  // Security regression: only the pool service, and only from this account, may be given use of the key.
  it('lets the pool service use the key from this account only', () => {
    const template = synth(defineUserDirectory('users', { legacyPreferredUsernameEmail: false, emailSender: '/entry/email::sendEmail' }));

    template.hasResourceProperties('AWS::KMS::Key', {
      KeyPolicy: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Effect: 'Allow',
            Principal: { Service: 'cognito-idp.amazonaws.com' },
            Action: ['kms:CreateGrant', 'kms:Encrypt'],
            Condition: { StringEquals: { 'aws:SourceAccount': env.account } },
          }),
        ]),
      },
    });
  });

  it('makes no key and no sender trigger for a directory without an email sender', () => {
    const template = synth(defineUserDirectory('users', { legacyPreferredUsernameEmail: false }));

    template.resourceCountIs('AWS::KMS::Key', 0);
    expect(JSON.stringify(template.toJSON())).not.toContain('CustomEmailSender');
  });

  it('refuses a directory that sets both an email sender and email templates', () => {
    const both = defineUserDirectory('users', {
      legacyPreferredUsernameEmail: false,
      emailSender: '/entry/email::sendEmail',
      emailTemplates: { resetPassword: '/entry/email::reset' },
    });

    expect(() => synth(both)).toThrow(/both emailSender and emailTemplates/);
  });
});

// The trigger lambdas and the policies holding their grants reach the service role by name, so without
// an explicit dependency a stack's first deploy can create either before the role, and AWS refuses it.
describe('QpqInfCoreUserDirectoryConstruct service role', () => {
  const synthWithRole = (withRole: boolean) => {
    const userDirectoryConfig = defineUserDirectory('users', { legacyPreferredUsernameEmail: false });
    const ownConfig = buildTestQpqConfig([defineAwsServiceAccountInfo(env.account, env.region), userDirectoryConfig], {
      configRoot: scratch.configRoot,
    });
    const stack = new Stack(new App(), 'inf', { env });
    const role = new aws_iam.Role(stack, 'service-role', { assumedBy: new aws_iam.ServicePrincipal('lambda.amazonaws.com') });

    const directory = new QpqInfCoreUserDirectoryConstruct(stack, 'users', {
      qpqConfig: ownConfig,
      userDirectoryConfig,
      serviceRole: withRole ? role : undefined,
    });
    // The role's policy grants on the pool, as the inf stack's does, so a dependency on the whole
    // role construct would be a cycle and the synth would fail.
    role.addToPrincipalPolicy(new aws_iam.PolicyStatement({ actions: ['cognito-idp:AdminGetUser'], resources: [directory.userPool.userPoolArn] }));

    return { template: Template.fromStack(stack), roleLogicalId: stack.getLogicalId(role.node.defaultChild as aws_iam.CfnRole) };
  };

  it('makes every trigger lambda wait for the service role, without a cycle', () => {
    const { template, roleLogicalId } = synthWithRole(true);
    const lambdas = Object.values(template.findResources('AWS::Lambda::Function'));

    expect(lambdas.length).toBeGreaterThan(0);
    lambdas.forEach((lambda) => expect(lambda.DependsOn).toEqual(expect.arrayContaining([roleLogicalId])));
  });

  it("makes every policy holding the lambdas' grants wait for the service role", () => {
    const { template, roleLogicalId } = synthWithRole(true);
    const policies = Object.values(template.findResources('AWS::IAM::ManagedPolicy'));

    expect(policies.length).toBeGreaterThan(0);
    policies.forEach((policy) => expect(policy.DependsOn).toEqual(expect.arrayContaining([roleLogicalId])));
  });

  it('adds no dependency when no service role is given', () => {
    const { template, roleLogicalId } = synthWithRole(false);

    Object.values(template.findResources('AWS::Lambda::Function')).forEach((lambda) => expect(lambda.DependsOn ?? []).not.toContain(roleLogicalId));
  });
});
