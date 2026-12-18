import { AwsDataStoreRemovalPolicy, defineAwsDataStoreRemovalPolicy, defineAwsServiceAccountInfo } from '@qpqjs/config-aws';
import { defineStorageDrive, QPQConfig, QPQConfigSetting, StorageDriveQPQConfigSetting, StorageDriveTier } from '@qpqjs/core';
import { buildTestQpqConfig } from '@qpqjs/testing';

import { App, aws_iam, Stack } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { describe, expect, it } from 'vitest';

import { QpqCoreStorageDriveConstruct } from './QpqCoreStorageDriveConstruct';

const buildConfig = (storageDriveConfig: StorageDriveQPQConfigSetting, extraSettings: QPQConfigSetting[] = []): QPQConfig =>
  buildTestQpqConfig([defineAwsServiceAccountInfo('123456789012', 'ap-southeast-2'), storageDriveConfig, ...extraSettings]);

const synth = (storageDriveConfig: StorageDriveQPQConfigSetting, withRole: boolean = true, extraSettings: QPQConfigSetting[] = []) => {
  const app = new App();
  const stack = new Stack(app, 'inf', { env: { account: '123456789012', region: 'ap-southeast-2' } });
  const serviceRole = withRole ? new aws_iam.Role(stack, 'role', { assumedBy: new aws_iam.ServicePrincipal('lambda.amazonaws.com') }) : undefined;

  new QpqCoreStorageDriveConstruct(stack, 'drive', {
    qpqConfig: buildConfig(storageDriveConfig, extraSettings),
    storageDriveConfig,
    serviceRole,
  });

  return Template.fromStack(stack);
};

// What CloudFormation does with each drive's bucket when the drive leaves the config, and whether its objects are emptied first.
const removalOf = (template: Template) => {
  const buckets = Object.values(template.findResources('AWS::S3::Bucket')) as { DeletionPolicy: string; UpdateReplacePolicy: string }[];

  return {
    deletionPolicies: buckets.map((bucket) => bucket.DeletionPolicy),
    updateReplacePolicies: buckets.map((bucket) => bucket.UpdateReplacePolicy),
    emptiesObjects: Object.keys(template.findResources('Custom::S3AutoDeleteObjects')).length > 0,
  };
};

const kept = { deletionPolicies: ['Retain'], updateReplacePolicies: ['Retain'], emptiesObjects: false };
const deleted = { deletionPolicies: ['Delete'], updateReplacePolicies: ['Delete'], emptiesObjects: true };

const retainDataStores = [defineAwsDataStoreRemovalPolicy(AwsDataStoreRemovalPolicy.retain)];
const destroyDataStores = [defineAwsDataStoreRemovalPolicy(AwsDataStoreRemovalPolicy.destroy)];

describe('QpqCoreStorageDriveConstruct removal', () => {
  it('deletes the bucket, emptying it first, when neither the drive nor the deployment says what to do', () => {
    expect(removalOf(synth(defineStorageDrive('uploads')))).toEqual(deleted);
  });

  it("follows the deployment's declared policy when the drive does not say", () => {
    expect(removalOf(synth(defineStorageDrive('uploads'), true, retainDataStores))).toEqual(kept);
    expect(removalOf(synth(defineStorageDrive('uploads'), true, destroyDataStores))).toEqual(deleted);
  });

  // The one way to protect a drive's files for certain: nothing else may override it.
  it('keeps a drive marked deleteOnRemove false, whatever the deployment says', () => {
    const drive = defineStorageDrive('contracts', { deleteOnRemove: false });

    expect(removalOf(synth(drive))).toEqual(kept);
    expect(removalOf(synth(drive, true, destroyDataStores))).toEqual(kept);
  });

  it('deletes a drive marked deleteOnRemove true, whatever the deployment says', () => {
    const drive = defineStorageDrive('scratch', { deleteOnRemove: true });

    expect(removalOf(synth(drive))).toEqual(deleted);
    expect(removalOf(synth(drive, true, retainDataStores))).toEqual(deleted);
  });
});

describe('QpqCoreStorageDriveConstruct lockedDown', () => {
  it('denies object reads to every principal except the service role', () => {
    const template = synth(defineStorageDrive('logs', { lockedDown: true }));

    template.hasResourceProperties('AWS::S3::BucketPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Sid: 'DenyObjectReadExceptServiceRole',
            Effect: 'Deny',
            Principal: { AWS: '*' },
            Action: ['s3:GetObject', 's3:GetObjectVersion'],
            Condition: { ArnNotEquals: { 'aws:PrincipalArn': [{ 'Fn::GetAtt': [Match.stringLikeRegexp('^role'), 'Arn'] }] } },
          }),
        ]),
      },
    });
  });

  it('never denies listing or bucket management', () => {
    const template = synth(defineStorageDrive('logs', { lockedDown: true }));
    const policies = template.findResources('AWS::S3::BucketPolicy');
    const statements = Object.values(policies).flatMap((policy: any) => policy.Properties.PolicyDocument.Statement);
    // The plain-http deny covers s3:* on purpose, but only when the request is not over tls. Every other deny must
    // stay limited to object reads.
    const isPlainHttpDeny = (statement: any) => statement.Condition?.Bool?.['aws:SecureTransport'] === 'false';
    const denied = statements
      .filter((statement: any) => statement.Effect === 'Deny' && !isPlainHttpDeny(statement))
      .flatMap((statement: any) => [statement.Action].flat());

    expect(denied).toEqual(['s3:GetObject', 's3:GetObjectVersion']);
  });

  it('adds no read deny when the drive is not lockedDown', () => {
    const template = synth(defineStorageDrive('logs'));
    const policies = template.findResources('AWS::S3::BucketPolicy');
    const statements = Object.values(policies).flatMap((policy: any) => policy.Properties.PolicyDocument.Statement);

    expect(statements.some((statement: any) => statement.Sid === 'DenyObjectReadExceptServiceRole')).toBe(false);
  });

  it('fails synth when lockedDown without a service role', () => {
    expect(() => synth(defineStorageDrive('logs', { lockedDown: true }), false)).toThrow(/lockedDown/);
  });
});

// Security regression: every drive bucket blocks all public access, is versioned and carries at least
// SSE-S3; a drive that names a crypto key moves to KMS with the bucket key on.
describe('QpqCoreStorageDriveConstruct bucket hardening', () => {
  it('blocks all public access, versions objects and encrypts with SSE-S3 by default', () => {
    const template = synth(defineStorageDrive('uploads'));

    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: { BlockPublicAcls: true, BlockPublicPolicy: true, IgnorePublicAcls: true, RestrictPublicBuckets: true },
      VersioningConfiguration: { Status: 'Enabled' },
      BucketEncryption: {
        ServerSideEncryptionConfiguration: [Match.objectLike({ ServerSideEncryptionByDefault: { SSEAlgorithm: 'AES256' } })],
      },
    });
    template.resourceCountIs('AWS::S3::Bucket', 1);
  });

  it('never grants public read through an ACL or a bucket policy', () => {
    const template = synth(defineStorageDrive('uploads'));
    const buckets = Object.values(template.findResources('AWS::S3::Bucket'));

    expect((buckets[0] as any).Properties.AccessControl).toBeUndefined();
    const policies = template.findResources('AWS::S3::BucketPolicy');
    const statements = Object.values(policies).flatMap((policy: any) => policy.Properties.PolicyDocument.Statement);
    const allowed = statements.filter((statement: any) => statement.Effect !== 'Deny');

    expect(allowed).toHaveLength(1);

    // A drive that is deleted on removal lets one role, the function that empties it, delete and list. Nothing
    // else is allowed: no wildcard principal and no object read.
    expect(allowed.map((statement: any) => statement.Principal)).toEqual(
      allowed.map(() => ({ AWS: { 'Fn::GetAtt': [expect.stringMatching(/^CustomS3AutoDeleteObjects.*Role/), 'Arn'] } })),
    );
    expect(allowed.flatMap((statement: any) => [statement.Action].flat())).toEqual(
      allowed.flatMap(() => ['s3:PutBucketPolicy', 's3:GetBucket*', 's3:List*', 's3:DeleteObject*']),
    );
  });

  it('allows nothing at all in the bucket policy of a drive that is kept', () => {
    const template = synth(defineStorageDrive('uploads', { deleteOnRemove: false }));
    const policies = template.findResources('AWS::S3::BucketPolicy');
    const statements = Object.values(policies).flatMap((policy: any) => policy.Properties.PolicyDocument.Statement);

    expect(statements.every((statement: any) => statement.Effect === 'Deny')).toBe(true);
  });
});

// Security regression: every drive bucket refuses plain-http requests (Security Hub S3.5), so a presigned url rewritten
// to http:// or an sdk call without tls is denied instead of served.
describe('QpqCoreStorageDriveConstruct transport', () => {
  it.each([
    ['plain drive', defineStorageDrive('uploads')],
    ['lockedDown drive', defineStorageDrive('logs', { lockedDown: true })],
  ])('denies plain http on a %s', (_name: any, drive: any) => {
    synth(drive).hasResourceProperties('AWS::S3::BucketPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({ Effect: 'Deny', Action: 's3:*', Principal: { AWS: '*' }, Condition: { Bool: { 'aws:SecureTransport': 'false' } } }),
        ]),
      },
    });
  });
});

describe('QpqCoreStorageDriveConstruct lifecycle rules', () => {
  it('maps each tier to its S3 storage class and honours enabled', () => {
    const template = synth(
      defineStorageDrive('archive', {
        lifecycleRules: [
          { prefix: 'logs/', transitions: [{ storageDriveTier: StorageDriveTier.DEEP_COLD_STORAGE, transitionAfterDays: 30 }] },
          { prefix: 'tmp/', deleteAfterDays: 7, enabled: false },
          { transitions: [{ storageDriveTier: StorageDriveTier.SMART_TIERING, transitionAfterDays: 1 }] },
        ],
      }),
    );

    template.hasResourceProperties('AWS::S3::Bucket', {
      LifecycleConfiguration: {
        Rules: Match.arrayWith([
          Match.objectLike({ Prefix: 'logs/', Status: 'Enabled', Transitions: [{ StorageClass: 'DEEP_ARCHIVE', TransitionInDays: 30 }] }),
          Match.objectLike({ Prefix: 'tmp/', Status: 'Disabled', ExpirationInDays: 7 }),
          Match.objectLike({ Status: 'Enabled', Transitions: [{ StorageClass: 'INTELLIGENT_TIERING', TransitionInDays: 1 }] }),
        ]),
      },
    });
  });

  it.each([
    [StorageDriveTier.OCCASIONAL_ACCESS, 'STANDARD_IA'],
    [StorageDriveTier.SINGLE_ZONE_OCCASIONAL_ACCESS, 'ONEZONE_IA'],
    [StorageDriveTier.COLD_STORAGE, 'GLACIER'],
    [StorageDriveTier.COLD_STORAGE_INSTANT_ACCESS, 'GLACIER_IR'],
    [StorageDriveTier.DEEP_COLD_STORAGE, 'DEEP_ARCHIVE'],
    [StorageDriveTier.SMART_TIERING, 'INTELLIGENT_TIERING'],
  ])('maps the %s tier to the %s storage class', (tier: StorageDriveTier, storageClass: string) => {
    const template = synth(
      defineStorageDrive('tiered', { lifecycleRules: [{ transitions: [{ storageDriveTier: tier, transitionAfterDays: 10 }] }] }),
    );

    template.hasResourceProperties('AWS::S3::Bucket', {
      LifecycleConfiguration: {
        Rules: [Match.objectLike({ Status: 'Enabled', Transitions: [{ StorageClass: storageClass, TransitionInDays: 10 }] })],
      },
    });
  });

  // Cost and retention regression: drive buckets are versioned, so without this an expired file is only
  // hidden and its bytes are billed forever.
  it('removes hidden versions a week after they are hidden on a rule with deleteAfterDays', () => {
    const template = synth(defineStorageDrive('logs', { lifecycleRules: [{ deleteAfterDays: 30 }] }));

    template.hasResourceProperties('AWS::S3::Bucket', {
      LifecycleConfiguration: {
        Rules: [Match.objectLike({ Status: 'Enabled', ExpirationInDays: 30, NoncurrentVersionExpiration: { NoncurrentDays: 7 } })],
      },
    });
  });

  it('keeps hidden versions on a rule without deleteAfterDays', () => {
    const template = synth(
      defineStorageDrive('archive', {
        lifecycleRules: [{ transitions: [{ storageDriveTier: StorageDriveTier.DEEP_COLD_STORAGE, transitionAfterDays: 30 }] }],
      }),
    );

    template.hasResourceProperties('AWS::S3::Bucket', {
      LifecycleConfiguration: {
        Rules: [Match.objectLike({ NoncurrentVersionExpiration: Match.absent(), NoncurrentVersionExpirationInDays: Match.absent() })],
      },
    });
  });

  it('refuses a transition to the REGULAR tier at synth', () => {
    expect(() =>
      synth(
        defineStorageDrive('bad', { lifecycleRules: [{ transitions: [{ storageDriveTier: StorageDriveTier.REGULAR, transitionAfterDays: 30 }] }] }),
      ),
    ).toThrow('not supported');
  });
});

describe('QpqCoreStorageDriveConstruct CloudFront access', () => {
  const synthWith = (allowCloudFrontRead: boolean, allowCloudFrontWrite: boolean) => {
    const storageDriveConfig = defineStorageDrive('uploads');
    const stack = new Stack(new App(), 'inf', { env: { account: '123456789012', region: 'ap-southeast-2' } });

    new QpqCoreStorageDriveConstruct(stack, 'drive', {
      qpqConfig: buildConfig(storageDriveConfig),
      storageDriveConfig,
      allowCloudFrontRead,
      allowCloudFrontWrite,
    });

    return Template.fromStack(stack);
  };

  const cloudFrontActions = (template: Template) => {
    const [policy] = Object.values(template.findResources('AWS::S3::BucketPolicy')) as any[];
    const statement = policy.Properties.PolicyDocument.Statement.find((s: any) => s.Sid === 'AllowCloudFrontServicePrincipal');
    return statement?.Action;
  };

  it('lets CloudFront only read a drive served as a site', () => {
    expect(cloudFrontActions(synthWith(true, false))).toBe('s3:GetObject');
  });

  it('lets CloudFront also write to a drive behind a private CDN web entry', () => {
    expect(cloudFrontActions(synthWith(true, true))).toEqual(['s3:GetObject', 's3:PutObject']);
  });
});
