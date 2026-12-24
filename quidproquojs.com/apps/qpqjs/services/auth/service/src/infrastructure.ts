import { QPQJS_USER_DIRECTORY, QpqjsServiceEnum } from '@qpqjs/constants';
import { defineDevServerOptions } from '@qpqjs/dev-server/config';
import { defineDynamicRoutes } from '@qpqjs/features';
import { defineQpqjsService } from '@qpqjs/service-utils';
import { defineWorkOsUserDirectories } from '@qpqjs/workos';
import { getDeploySetting } from 'quidproquo';

import * as dynamicRoutes from './entry/controller';

export default [
  defineDevServerOptions({ views: { port: 3087 } }),

  // never change the app name, it will result in a new stack!
  // The login routes come from defineAuthSystem, which every service declares and only this one deploys.
  defineQpqjsService(QpqjsServiceEnum.Auth, __dirname, '../../../../../../dist/apps/qpqjs/services/auth/service'),

  // Only this service checks this directory's tokens. One that starts to needs this setting too.
  defineWorkOsUserDirectories([{ userDirectoryName: QPQJS_USER_DIRECTORY, clientId: getDeploySetting('WORKOS_CLIENT_ID') }]),

  defineDynamicRoutes(dynamicRoutes),
];
