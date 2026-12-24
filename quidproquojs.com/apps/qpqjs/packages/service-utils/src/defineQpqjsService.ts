import {
  ApiLayer,
  AwsDataStoreRemovalPolicy,
  defineAwsDataStoreRemovalPolicy,
  defineAwsServiceAccountInfo,
  getAwsServiceAccountInfosForDeployments,
} from '@qpqjs/config-aws';
import { QPQJS_LEGACY_UNSUFFIXED_ROOT_DOMAIN, QPQJS_USER_DIRECTORY, QpqjsServiceEnum, qpqjsServiceNames } from '@qpqjs/constants';
import { defineAdminSettings, defineAdminUserDirectory, defineOpenApiRoutes } from '@qpqjs/features';
import {
  defineApi,
  defineApplicationModule,
  defineApplicationVersion,
  defineAuthSystem,
  defineCache,
  defineDefaultRouteOptions,
  defineDns,
  defineEmailReceivingDomain,
  defineFrontendBundleOptions,
  getDeploySettingList,
  QPQConfig,
  UserDirectoryIdentityProvider,
} from 'quidproquo';

import { execSync } from 'child_process';

// Identity comes from the selected deployment in deploy.config.json, primed by the CLI.
const modulePrefix = process.env.APPLICATION_NAME!;

// Deployments (by name in deploy.config.json) whose services this one may reach
// across accounts. Add a developer's feature deployment here to share with it.
const crossDeploymentNames = ['production', 'staging'];

export const defineQpqjsService = (
  service: QpqjsServiceEnum,
  configRoot: string,
  apiBuildPath: string,
  apiLayers: ApiLayer[] = [],
  lambdaMemoryInMiB = 1024,
): QPQConfig => [
  defineApplicationModule(modulePrefix, service, process.env.ENVIRONMENT!, configRoot, apiBuildPath, process.env.FEATURE_NAME),

  defineApplicationVersion(`${execSync('git rev-parse --short HEAD').toString().trim()}-${new Date().toISOString()}`),

  // Root domains come from the deployment's ROOT_DOMAINS setting, primary first.
  defineDns(getDeploySettingList('ROOT_DOMAINS'), { legacyUnsuffixedRootDomain: QPQJS_LEGACY_UNSUFFIXED_ROOT_DOMAIN }),
  // Same domain bootstrap.qpq.ts declares: bootstrap owns the records, a service's
  // defineEmailReceiver resolves its recipients from it.
  defineEmailReceivingDomain('inbox', { receiveAtRoot: true }),

  defineAdminUserDirectory({
    owner: {
      module: QpqjsServiceEnum.Admin,
    },
  }),

  defineAuthSystem(QpqjsServiceEnum.Auth, QPQJS_USER_DIRECTORY, {
    legacyPreferredUsernameEmail: true,
    identityProviders: [UserDirectoryIdentityProvider.Google, UserDirectoryIdentityProvider.Apple],
  }),

  defineAwsServiceAccountInfo(
    process.env.AWS_DEFAULT_ACCOUNT!,
    process.env.AWS_DEFAULT_REGION!,

    getAwsServiceAccountInfosForDeployments(crossDeploymentNames, qpqjsServiceNames),
    {
      apiLayers,
      lambdaMaxMemoryInMiB: lambdaMemoryInMiB,
      logServiceName: QpqjsServiceEnum.Admin,

      // Auth is off because its logs would hold passwords and tokens.
      disableLogs: [QpqjsServiceEnum.Admin, QpqjsServiceEnum.Auth].includes(service),
      disableLambdaWarming: true,
      instantLogs: true,
    },
  ),

  // No WAF: see bootstrap.qpq.ts. Attaching here needs the bootstrap web ACLs to exist.
  // defineWafProtection(),

  // Module-federation singletons beyond the react and @qpqjs/web defaults.
  defineFrontendBundleOptions({
    sharedSingletons: ['chakra', 'zod'],
  }),

  defineApi('api'),
  defineDefaultRouteOptions('api', {
    allowedOrigins: [
      'http://localhost:3080',
      'http://localhost:3081',
      'http://localhost:3082',
      '*',
      { api: 'admin', service: QpqjsServiceEnum.Admin },
      { api: 'views' },
    ],
  }),

  defineCache(
    'default',
    {
      defaultTTLInSeconds: 86400,
      maxTTLInSeconds: 172800,
      minTTLInSeconds: 900,
      mustRevalidate: false,
    },
    {
      owner: {
        module: QpqjsServiceEnum.Shell,
      },
    },
  ),

  defineAdminSettings(QpqjsServiceEnum.Admin, {
    services: qpqjsServiceNames,
    logRetentionDays: 90,
  }),

  // Every service documents itself: reference page at /v1/docs, the generated
  // OpenAPI document at /v1/docs/openapi.json. Public, like the docs site.
  defineOpenApiRoutes({
    info: { title: `${modulePrefix} ${service}`, version: '1.0.0' },
  }),

  // turning this off is super painful for maintaince, dont be a nubbet.
  defineAwsDataStoreRemovalPolicy(AwsDataStoreRemovalPolicy.destroy),
];
