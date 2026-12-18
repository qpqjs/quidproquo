import { awsNamingUtils, qpqConfigAwsUtils } from '@qpqjs/config-aws';
import { qpqCoreUtils } from '@qpqjs/core';
import { DomainTarget, qpqWebServerUtils, StorageDriveCdnQPQWebServerConfigSetting } from '@qpqjs/webserver';

import { aws_cloudfront, aws_cloudfront_origins, aws_iam, aws_kms, aws_lambda, aws_route53, aws_route53_targets, aws_s3, aws_ssm } from 'aws-cdk-lib';
import * as cdk from 'aws-cdk-lib';
import { Provider } from 'aws-cdk-lib/custom-resources';
import { Construct } from 'constructs';

import * as qpqDeployAwsUtils from '../../../../utils';
import { domainScopedId, lookupHostedZone, resolveDeployHostForRoot, resolveHostedZoneForHost } from '../../../../utils/domain';
import { QpqConstructBlock, QpqConstructBlockProps } from '../../../base/QpqConstructBlock';
import { lookupDomainCertificate } from '../../../basic/DomainCertificateLookup';
import { convertSecurityHeadersFromQpqSecurityHeaders } from '../webEntry/utils/securityHeaders';
import { buildPublicKeyPemHandlerCode } from './utils/buildPublicKeyPemHandlerCode';
import { buildStorageDriveCdnPathFunctionCode } from './utils/buildStorageDriveCdnPathFunctionCode';

/** Props for {@link WebQpqWebserverStorageDriveCdnConstruct}. */
export type WebQpqWebserverStorageDriveCdnConstructProps = {
  storageDriveCdnConfig: StorageDriveCdnQPQWebServerConfigSetting;
} & QpqConstructBlockProps;

/**
 * Query strings S3 acts on that a signed download link may carry. Only these reach the bucket: CloudFront's own
 * signing parameters (Expires, Signature, Key-Pair-Id, Hash-Algorithm) must not, or S3 would read them as its own.
 */
const FORWARDED_QUERY_STRINGS = ['response-content-disposition', 'response-cache-control', 'response-content-type'];

/**
 * A storage drive's CDN (`defineStorageDriveCdn`): a CloudFront distribution in front of the drive's bucket
 * that serves nothing without a valid signed link. Files are read through `/download/<key>` and written through
 * `/upload/<key>`; a viewer request function strips the first segment so S3 always sees the real key, and refuses
 * any other path or a method the door does not allow.
 *
 * Links are signed with a per-drive KMS RSA key (SHA-256), so the private key never leaves KMS. CloudFormation cannot
 * hand out a KMS key's public half, so one custom resource reads it for the CloudFront public key. That resource only
 * reads, and does nothing on delete, so it can never hold a stack teardown up.
 */
export class WebQpqWebserverStorageDriveCdnConstruct extends QpqConstructBlock {
  constructor(scope: Construct, id: string, props: WebQpqWebserverStorageDriveCdnConstructProps) {
    super(scope, id, props);

    const cdn = props.storageDriveCdnConfig;
    const driveName = cdn.storageDriveName;
    const driveConfig = qpqCoreUtils.getStorageDriveByName(driveName, props.qpqConfig);
    if (!driveConfig) {
      throw new Error(`defineStorageDriveCdn names drive [${driveName}], which this service does not define`);
    }
    if (driveConfig.cryptoKeyName) {
      throw new Error(`Drive [${driveName}] has a CDN, but is encrypted with a crypto key, which is not supported yet`);
    }

    // The drive's bucket grants CloudFront read and write (see allowCloudFrontWrite on the drive's construct), so the bucket is only looked up here.
    const originBucket = aws_s3.Bucket.fromBucketName(this, 'src-bucket-lookup', this.resourceName(driveName));

    const signingKey = new aws_kms.Key(this, 'signing-key', {
      alias: awsNamingUtils.getStorageDriveCdnKeyAlias(driveName, props.qpqConfig),
      description: `Signs the links of drive ${driveName}`,
      keySpec: aws_kms.KeySpec.RSA_2048,
      keyUsage: aws_kms.KeyUsage.SIGN_VERIFY,
      enableKeyRotation: false,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    qpqDeployAwsUtils.applyEnvironmentTags(signingKey, props.qpqConfig);

    // Reads the key's public half as PEM. Delete does nothing and answers success, so a teardown never waits on it.
    const publicKeyPemFunction = new aws_lambda.Function(this, 'public-key-pem', {
      runtime: aws_lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: aws_lambda.Code.fromInline(buildPublicKeyPemHandlerCode()),
      timeout: cdk.Duration.seconds(30),
    });
    signingKey.grant(publicKeyPemFunction, 'kms:GetPublicKey');

    const publicKeyPemProvider = new Provider(this, 'public-key-pem-provider', {
      onEventHandler: publicKeyPemFunction,
    });

    const publicKeyPem = new cdk.CustomResource(this, 'public-key-pem-resource', {
      serviceToken: publicKeyPemProvider.serviceToken,
      properties: { KeyId: signingKey.keyArn },
    });

    const publicKey = new aws_cloudfront.PublicKey(this, 'public-key', {
      encodedKey: publicKeyPem.getAttString('PublicKeyPem'),
      comment: `Checks the links of drive ${driveName}`,
    });

    const keyGroup = new aws_cloudfront.KeyGroup(this, 'key-group', {
      items: [publicKey],
      comment: `Signers for drive ${driveName}`,
    });

    const target: DomainTarget = {
      subdomain: cdn.domain.subDomainName,
      service: cdn.domain.onRootDomain ? undefined : qpqCoreUtils.getApplicationModuleName(props.qpqConfig),
    };
    const rootDomains = qpqWebServerUtils.getRootDomains(props.qpqConfig);
    const domainNames = rootDomains.map((rootDomain) => resolveDeployHostForRoot(props.qpqConfig, rootDomain, target));
    const primaryDomainName = domainNames[0];
    if (!primaryDomainName) {
      throw new Error(`CDN for drive [${driveName}] resolved to no host`);
    }

    const certificate = lookupDomainCertificate(this, 'us-east-1', props.qpqConfig, driveName);

    // CORS answers come from the bucket's own CORS rules, so this policy only adds the security headers.
    const responseHeadersPolicy = new aws_cloudfront.ResponseHeadersPolicy(this, 'dist-rhp', {
      responseHeadersPolicyName: this.resourceName(driveName),
      securityHeadersBehavior: convertSecurityHeadersFromQpqSecurityHeaders(props.qpqConfig),
    });

    const originRequestPolicy = new aws_cloudfront.OriginRequestPolicy(this, 'dist-orp', {
      originRequestPolicyName: this.resourceName(driveName),
      queryStringBehavior: aws_cloudfront.OriginRequestQueryStringBehavior.allowList(...FORWARDED_QUERY_STRINGS),
      headerBehavior: aws_cloudfront.OriginRequestHeaderBehavior.allowList(
        'Origin',
        'Access-Control-Request-Method',
        'Access-Control-Request-Headers',
        'Content-Type',
        'Content-Disposition',
      ),
      cookieBehavior: aws_cloudfront.OriginRequestCookieBehavior.none(),
    });

    const pathFunction = new aws_cloudfront.Function(this, 'path', {
      functionName: this.qpqResourceName(driveName, 'cdnp'),
      runtime: aws_cloudfront.FunctionRuntime.JS_2_0,
      code: aws_cloudfront.FunctionCode.fromInline(buildStorageDriveCdnPathFunctionCode()),
    });

    const distribution = new aws_cloudfront.Distribution(this, 'distribution', {
      defaultBehavior: {
        origin: aws_cloudfront_origins.S3BucketOrigin.withOriginAccessControl(originBucket),
        allowedMethods: aws_cloudfront.AllowedMethods.ALLOW_ALL,
        cachedMethods: aws_cloudfront.CachedMethods.CACHE_GET_HEAD,
        cachePolicy: aws_cloudfront.CachePolicy.CACHING_DISABLED,
        originRequestPolicy,
        responseHeadersPolicy,
        viewerProtocolPolicy: aws_cloudfront.ViewerProtocolPolicy.HTTPS_ONLY,
        compress: false,
        trustedKeyGroups: [keyGroup],
        functionAssociations: [{ eventType: aws_cloudfront.FunctionEventType.VIEWER_REQUEST, function: pathFunction }],
      },
      domainNames,
      certificate,
      webAclId: qpqConfigAwsUtils.isWafProtectionEnabled(props.qpqConfig)
        ? aws_ssm.StringParameter.valueForStringParameter(this, qpqConfigAwsUtils.getWafWebAclArnSsmParameterName('cloudfront', props.qpqConfig))
        : undefined,
    });
    qpqDeployAwsUtils.applyEnvironmentTags(distribution, props.qpqConfig);

    rootDomains.forEach((rootDomain, index) => {
      const domainName = domainNames[index]!;
      new aws_route53.ARecord(this, domainScopedId(props.qpqConfig, 'web-alias', rootDomain), {
        zone: lookupHostedZone(this, resolveHostedZoneForHost(props.qpqConfig, domainName)),
        recordName: domainName,
        target: aws_route53.RecordTarget.fromAlias(new aws_route53_targets.CloudFrontTarget(distribution)),
      });
    });

    const linksParameterName = awsNamingUtils.getStorageDriveCdnLinksSsmParameterName(driveName, props.qpqConfig);
    new aws_ssm.StringParameter(this, 'links-parameter', {
      parameterName: linksParameterName,
      stringValue: cdk.Stack.of(this).toJsonString({ domain: primaryDomainName, keyPairId: publicKey.publicKeyId }),
    });

    // The service's functions make the links: they may sign with this key and read where to point them.
    const serviceRole = this.getServiceRole();
    signingKey.grant(serviceRole, 'kms:Sign');
    serviceRole.addToPrincipalPolicy(
      new aws_iam.PolicyStatement({
        effect: aws_iam.Effect.ALLOW,
        actions: ['ssm:GetParameter'],
        resources: [
          `arn:aws:ssm:${qpqConfigAwsUtils.getApplicationModuleDeployRegion(props.qpqConfig)}:${qpqConfigAwsUtils.getApplicationModuleDeployAccountId(props.qpqConfig)}:parameter${linksParameterName}`,
        ],
      }),
    );
  }
}
