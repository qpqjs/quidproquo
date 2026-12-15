import { defineAwsServiceAccountInfo } from '@qpqjs/config-aws';
import { defineStorageDrive, QPQConfig } from '@qpqjs/core';
import { buildTestQpqConfig, createScratchBuildRoot } from '@qpqjs/testing';
import { defineCache, defineDns, defineSeo, defineWebEntry, QPQConfigAdvancedWebEntrySettings, qpqWebServerUtils } from '@qpqjs/webserver';

import { App, Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { describe, expect, it } from 'vitest';

import { WebQpqWebserverWebEntryConstruct } from './WebQpqWebserverWebEntryConstruct';

// Served from an existing drive so no build directory has to exist for the asset upload.
const baseOptions: QPQConfigAdvancedWebEntrySettings = {
  domain: { onRootDomain: true },
  storageDrive: { sourceStorageDrive: 'website', autoUpload: false },
};

// Code.fromAsset needs the edge function bundle folders to exist, so the config roots at a scratch build dir.
const { configRoot } = createScratchBuildRoot(
  ['cloudFrontRequestEvent_viewerRequest', 'cloudFrontRequestEvent_originRequest'],
  'qpq-web-entry-synth-',
);

const buildStack = (options: Partial<QPQConfigAdvancedWebEntrySettings> = {}, extra: QPQConfig = [], region = 'ap-southeast-2') => {
  const qpqConfig: QPQConfig = buildTestQpqConfig(
    [
      defineAwsServiceAccountInfo('123456789012', region),
      defineDns(['example.com']),
      defineStorageDrive('website'),
      defineWebEntry('site', { ...baseOptions, ...options }),
      ...extra,
    ],
    { configRoot },
  );
  const stack = new Stack(new App(), 'web', { env: { account: '123456789012', region } });

  new WebQpqWebserverWebEntryConstruct(stack, 'entry', { qpqConfig, webEntryConfig: qpqWebServerUtils.getWebEntryConfigs(qpqConfig)[0]! });

  return stack;
};

const synth = (options: Partial<QPQConfigAdvancedWebEntrySettings> = {}) => Template.fromStack(buildStack(options));

// Edge functions live in us-east-1. Synthesising there keeps them in this stack, where a template can be read
// without the support stack CDK adds for any other region.
//
// TODO: @joe-coady: the cycle check is skipped because an seo route cannot be deployed yet: the origin-request
// function runs as the service role, whose invalidation grant names the distribution, which needs the function.
const synthWithSeo = (extra: QPQConfig) => Template.fromStack(buildStack({}, extra, 'us-east-1'), { skipCyclicalDependenciesCheck: true });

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

const ALL_VIEWER_EXCEPT_HOST_HEADER_POLICY_ID = 'b689b0a8-53d0-40ab-baf2-68738e2966ac';

const behaviourForPath = (template: Template, pathPattern: string) => {
  const [distribution] = Object.values(template.findResources('AWS::CloudFront::Distribution')) as any[];
  return distribution.Properties.DistributionConfig.CacheBehaviors.find((behaviour: any) => behaviour.PathPattern === pathPattern);
};

// Security regression: a query string reaches an seo story only on a route that is not cached. A cache policy leaves
// query strings out of its key, so a cached route that read the query would serve one caller's page to every other
// query on the same path.
describe('WebQpqWebserverWebEntryConstruct seo query strings', () => {
  it('forwards the query string to the edge functions of an seo route with no cache policy', () => {
    const behaviour = behaviourForPath(synthWithSeo([defineSeo('/products/{productId}', '/entry/seo/product::renderProductSeo')]), '/products/*');

    expect(behaviour.OriginRequestPolicyId).toBe(ALL_VIEWER_EXCEPT_HOST_HEADER_POLICY_ID);
    expect(behaviour.LambdaFunctionAssociations.map((association: any) => association.EventType)).toEqual(['viewer-request', 'origin-request']);
  });

  it('forwards no query string on an seo route that has a cache policy', () => {
    const cache = defineCache('public', { minTTLInSeconds: 1, maxTTLInSeconds: 100, defaultTTLInSeconds: 10, mustRevalidate: true });
    const seo = defineSeo('/products/{productId}', '/entry/seo/product::renderProductSeo', { cacheSettingsName: 'public' });

    const behaviour = behaviourForPath(synthWithSeo([cache, seo]), '/products/*');

    expect(behaviour.CachePolicyId).toBeDefined();
    expect(behaviour.OriginRequestPolicyId).toBeUndefined();
  });

  it('forwards no query string on the default behaviour or an ignore-cache behaviour', () => {
    const template = synth({ ignoreCache: ['index.html'] });
    const [distribution] = Object.values(template.findResources('AWS::CloudFront::Distribution')) as any[];

    expect(distribution.Properties.DistributionConfig.DefaultCacheBehavior.OriginRequestPolicyId).not.toBe(ALL_VIEWER_EXCEPT_HOST_HEADER_POLICY_ID);
    expect(behaviourForPath(template, 'index.html').OriginRequestPolicyId).toBeUndefined();
  });
});
