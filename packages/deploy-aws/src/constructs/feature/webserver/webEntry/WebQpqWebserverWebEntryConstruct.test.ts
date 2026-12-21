import { defineAwsServiceAccountInfo } from '@qpqjs/config-aws';
import { defineStorageDrive, QPQConfig } from '@qpqjs/core';
import { buildTestQpqConfig } from '@qpqjs/testing';
import { defineDns, defineWebEntry, QPQConfigAdvancedWebEntrySettings, qpqWebServerUtils } from '@qpqjs/webserver';

import { App, Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { WebQpqWebserverWebEntryConstruct } from './WebQpqWebserverWebEntryConstruct';

// Served from an existing drive so no build directory has to exist for the asset upload.
const baseOptions: QPQConfigAdvancedWebEntrySettings = {
  domain: { onRootDomain: true },
  storageDrive: { sourceStorageDrive: 'website', autoUpload: false },
};

const synth = (options: Partial<QPQConfigAdvancedWebEntrySettings> = {}, configRoot?: string) => {
  const qpqConfig: QPQConfig = buildTestQpqConfig(
    [
      defineAwsServiceAccountInfo('123456789012', 'ap-southeast-2'),
      defineDns(['example.com']),
      defineStorageDrive('website'),
      defineWebEntry('site', { ...baseOptions, ...options }),
    ],
    { configRoot },
  );
  const stack = new Stack(new App(), 'web', { env: { account: '123456789012', region: 'ap-southeast-2' } });

  new WebQpqWebserverWebEntryConstruct(stack, 'entry', { qpqConfig, webEntryConfig: qpqWebServerUtils.getWebEntryConfigs(qpqConfig)[0]! });

  return Template.fromStack(stack);
};

const securityHeadersConfig = (template: Template) => {
  const policies = Object.values(template.findResources('AWS::CloudFront::ResponseHeadersPolicy'));
  expect(policies).toHaveLength(1);
  return (policies[0] as any).Properties.ResponseHeadersPolicyConfig.SecurityHeadersConfig;
};

// Security regression: every web entry answers with the baseline browser hardening headers whether or not the app
// configured any, while a content security policy (which needs the app's own host list) is added only when configured.
describe('WebQpqWebserverWebEntryConstruct security headers', () => {
  it('always sends hsts, nosniff, frame deny and a referrer policy, with no csp unless configured', () => {
    const config = securityHeadersConfig(synth());

    expect(config.StrictTransportSecurity).toMatchObject({ Override: true, IncludeSubdomains: true, Preload: true });
    expect(config.ContentTypeOptions).toEqual({ Override: true });
    expect(config.FrameOptions).toEqual({ FrameOption: 'DENY', Override: true });
    expect(config.ReferrerPolicy).toEqual({ ReferrerPolicy: 'strict-origin-when-cross-origin', Override: true });
    expect(config.ContentSecurityPolicy).toBeUndefined();
  });

  it('attaches the policy to the default behaviour and every ignore-cache behaviour', () => {
    const template = synth({ ignoreCache: ['index.html', 'remoteEntry.js'] });
    const [distribution] = Object.values(template.findResources('AWS::CloudFront::Distribution')) as any[];
    const behaviours = [
      distribution.Properties.DistributionConfig.DefaultCacheBehavior,
      ...distribution.Properties.DistributionConfig.CacheBehaviors,
    ];

    expect(behaviours).toHaveLength(3);
    for (const behaviour of behaviours) {
      expect(behaviour.ResponseHeadersPolicyId).toBeDefined();
    }
  });

  it('adds the csp when security headers are configured', () => {
    const config = securityHeadersConfig(
      synth({ securityHeaders: { contentSecurityPolicy: { override: true, contentSecurityPolicy: { 'default-src': ["'self'"] } } } }),
    );

    expect(config.ContentSecurityPolicy.ContentSecurityPolicy).toContain("default-src 'self'");
  });
});

const distributionConfig = (template: Template) => {
  const [distribution] = Object.values(template.findResources('AWS::CloudFront::Distribution')) as any[];
  return distribution.Properties.DistributionConfig;
};

describe('WebQpqWebserverWebEntryConstruct not found and clean urls', () => {
  it('answers a missing file with the root page and a 200 by default, with no function', () => {
    const template = synth();

    expect(distributionConfig(template).CustomErrorResponses).toEqual([
      expect.objectContaining({ ErrorCode: 404, ResponseCode: 200, ResponsePagePath: '/' }),
      expect.objectContaining({ ErrorCode: 403, ResponseCode: 200, ResponsePagePath: '/' }),
    ]);
    template.resourceCountIs('AWS::CloudFront::Function', 0);
  });

  it('answers a missing file with the not-found page and a 404 when one is set', () => {
    expect(distributionConfig(synth({ notFoundPage: '404.html' })).CustomErrorResponses).toEqual([
      expect.objectContaining({ ErrorCode: 404, ResponseCode: 404, ResponsePagePath: '/404.html' }),
      expect.objectContaining({ ErrorCode: 403, ResponseCode: 404, ResponsePagePath: '/404.html' }),
    ]);
  });

  it('puts the clean urls function on the default and every ignore-cache behaviour', () => {
    const template = synth({ cleanUrls: true, ignoreCache: ['index.html'] });
    const config = distributionConfig(template);

    template.resourceCountIs('AWS::CloudFront::Function', 1);
    for (const behaviour of [config.DefaultCacheBehavior, ...config.CacheBehaviors]) {
      expect(behaviour.FunctionAssociations).toEqual([expect.objectContaining({ EventType: 'viewer-request' })]);
    }
  });
});

describe('WebQpqWebserverWebEntryConstruct upload', () => {
  let buildPath: string;

  beforeAll(() => {
    buildPath = fs.mkdtempSync(path.join(os.tmpdir(), 'qpq-web-entry-'));
    fs.writeFileSync(path.join(buildPath, 'index.html'), '<!doctype html>');
  });

  afterAll(() => {
    fs.rmSync(buildPath, { recursive: true, force: true });
  });

  it('gives the upload lambda room for a zipped and an unpacked build together', () => {
    const template = synth({ buildPath, storageDrive: { autoUpload: true } }, '');

    template.resourceCountIs('Custom::CDKBucketDeployment', 1);
    template.hasResourceProperties('AWS::Lambda::Function', {
      EphemeralStorage: { Size: 4096 },
    });
  });
});
