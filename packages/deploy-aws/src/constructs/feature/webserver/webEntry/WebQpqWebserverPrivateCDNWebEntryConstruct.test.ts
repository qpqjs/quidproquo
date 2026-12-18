import { defineAwsServiceAccountInfo } from '@qpqjs/config-aws';
import { defineStorageDrive, QPQConfig } from '@qpqjs/core';
import { buildTestQpqConfig } from '@qpqjs/testing';
import { defineDns, defineWebEntry, QPQConfigAdvancedWebEntrySettings, qpqWebServerUtils } from '@qpqjs/webserver';

import { App, Stack } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { describe, expect, it } from 'vitest';

import { WebQpqWebserverPrivateCDNWebEntryConstruct } from './WebQpqWebserverPrivateCDNWebEntryConstruct';

const baseOptions: QPQConfigAdvancedWebEntrySettings = {
  domain: { onRootDomain: true, subDomainName: 'files' },
  storageDrive: { sourceStorageDrive: 'uploads', autoUpload: false },
  privateCDNForStorageDriveLinks: true,
};

const synth = (options: Partial<QPQConfigAdvancedWebEntrySettings> = {}, encrypted = false) => {
  const qpqConfig: QPQConfig = buildTestQpqConfig([
    defineAwsServiceAccountInfo('123456789012', 'ap-southeast-2'),
    defineDns(['example.com']),
    defineStorageDrive('uploads', encrypted ? { cryptoKeyName: 'files-key' } : undefined),
    defineWebEntry('files', { ...baseOptions, ...options }),
  ]);
  const stack = new Stack(new App(), 'web', { env: { account: '123456789012', region: 'ap-southeast-2' } });

  new WebQpqWebserverPrivateCDNWebEntryConstruct(stack, 'entry', { qpqConfig, webEntryConfig: qpqWebServerUtils.getWebEntryConfigs(qpqConfig)[0]! });

  return Template.fromStack(stack);
};

describe('WebQpqWebserverPrivateCDNWebEntryConstruct', () => {
  it('serves only signed requests, uncached, through the path function', () => {
    const template = synth();
    const [distribution] = Object.values(template.findResources('AWS::CloudFront::Distribution')) as any[];
    const config = distribution.Properties.DistributionConfig;

    expect(config.DefaultCacheBehavior.TrustedKeyGroups).toHaveLength(1);
    expect(config.DefaultCacheBehavior.AllowedMethods).toContain('PUT');
    expect(config.DefaultCacheBehavior.FunctionAssociations).toHaveLength(1);
    expect(config.DefaultCacheBehavior.ViewerProtocolPolicy).toBe('https-only');
    expect(config.CustomErrorResponses).toBeUndefined();
    expect(config.DefaultRootObject).toBeUndefined();
    expect(config.Aliases).toEqual(['files.development.example.com']);
  });

  it('signs with a KMS RSA key and reads its public half through a custom resource', () => {
    const template = synth();

    template.hasResourceProperties('AWS::KMS::Key', { KeySpec: 'RSA_2048', KeyUsage: 'SIGN_VERIFY' });
    template.resourceCountIs('AWS::CloudFront::PublicKey', 1);
    template.resourceCountIs('AWS::CloudFront::KeyGroup', 1);
    template.resourceCountIs('AWS::CloudFormation::CustomResource', 1);
    template.resourceCountIs('AWS::SecretsManager::Secret', 0);
  });

  it('forwards only the S3 response overrides, never the signing query', () => {
    const template = synth();

    template.hasResourceProperties('AWS::CloudFront::OriginRequestPolicy', {
      OriginRequestPolicyConfig: Match.objectLike({
        QueryStringsConfig: {
          QueryStringBehavior: 'whitelist',
          QueryStrings: ['response-content-disposition', 'response-cache-control', 'response-content-type'],
        },
      }),
    });
  });

  it('publishes the host and key pair for the link processors', () => {
    const template = synth();
    const [parameter] = Object.values(template.findResources('AWS::SSM::Parameter')) as any[];

    expect(parameter.Properties.Name).toMatch(/^\/qpq\/cdn-links\/files-/);
    expect(JSON.stringify(parameter.Properties.Value)).toContain('files.development.example.com');
  });

  it('refuses an entry that also publishes files', () => {
    expect(() => synth({ buildPath: './dist' })).toThrow(/cannot be combined/);
  });

  it('refuses an encrypted drive for now', () => {
    expect(() => synth({}, true)).toThrow(/crypto key/);
  });
});
