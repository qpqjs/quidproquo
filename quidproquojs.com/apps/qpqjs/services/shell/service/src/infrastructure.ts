import { QpqjsServiceEnum } from '@qpqjs/constants';
import { defineDevServerOptions } from '@qpqjs/dev-server/config';
import { defineDynamicRoutes } from '@qpqjs/features';
import { defineQpqjsService } from '@qpqjs/service-utils';
import { defineActionProcessors, defineStorageDrive, defineWebEntry, QPQConfigAdvancedWebEntrySettings } from 'quidproquo';

import * as dynamicRoutes from './entry/controller';

const webBuildPath = '../../../../../../dist/apps/qpqjs/services/shell/views';

// shell is the module-federation host: its views bundle is the root website,
// every other service's views hang off views.<domain>/<service>. The deploy
// tooling (qpq go) uploads into these two drives.
const websiteWebEntryStorageDriveName = 'website';
const webEntryOptions: QPQConfigAdvancedWebEntrySettings = {
  buildPath: webBuildPath,

  cacheSettingsName: 'default',
  domain: {
    onRootDomain: true,
  },
  storageDrive: {
    sourceStorageDrive: websiteWebEntryStorageDriveName,
    autoUpload: false,
  },

  ignoreCache: ['index.html', 'remoteEntry.js', 'mf-manifest.json'],
};

const mfeHostWebEntryStorageDriveName = 'views';
const mfeHostWebEntryOptions: QPQConfigAdvancedWebEntrySettings = {
  buildPath: webBuildPath,
  cacheSettingsName: 'default',
  domain: {
    subDomainName: 'views',
    onRootDomain: true,
  },
  storageDrive: {
    sourceStorageDrive: mfeHostWebEntryStorageDriveName,
    autoUpload: false,
  },

  ignoreCache: ['*/index.js', '*/index.html', '*/remoteEntry.js', '*/mf-manifest.json'],
};

// The Docusaurus docs site. No storage drive: the web entry owns its bucket,
// and autoUpload (the default) packages docusaurus/build as a CDK asset at
// synth time, uploads it at deploy time, and invalidates the distribution,
// so `docusaurus` must be built before the web stack deploys.
const docsWebEntryOptions: QPQConfigAdvancedWebEntrySettings = {
  buildPath: '../../../../../../docusaurus/build',
  cacheSettingsName: 'default',
  domain: {
    subDomainName: 'docs',
    onRootDomain: true,
  },
};

export default [
  defineDevServerOptions({
    views: { port: 3080 },
    // The docker image hosts the docs site on this port; AWS gives it docs.<domain>.
    webEntries: { docs: { port: 3090 } },
  }),

  // never change the app name, it will result in a new stack!
  defineQpqjsService(QpqjsServiceEnum.Shell, __dirname, '../../../../../../dist/apps/qpqjs/services/shell/service'),

  defineStorageDrive(websiteWebEntryStorageDriveName),
  defineWebEntry('website', webEntryOptions),

  defineStorageDrive(mfeHostWebEntryStorageDriveName),
  defineWebEntry('views', mfeHostWebEntryOptions),

  defineWebEntry('docs', docsWebEntryOptions),

  defineDynamicRoutes(dynamicRoutes),

  // The site's own Runtime actions (askRuntimeGet, askRuntimeGetVersion): they
  // report the node and v8 versions the lambda runs on for the public /runtime route.
  defineActionProcessors({
    basePath: __dirname,
    relativePath: './actionProcessor/runtime/getRuntimeActionProcessor',
    functionName: 'getRuntimeActionProcessor',
  }),
];
