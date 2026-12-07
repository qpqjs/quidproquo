import { QpqjsServiceEnum } from '@qpqjs/constants';
import { defineDevServerOptions } from '@qpqjs/dev-server/config';
import { ADMIN_USER_DIRECTORY_NAME, defineMailboxes } from '@qpqjs/features';
import { defineQpqjsService } from '@qpqjs/service-utils';

export default [
  defineDevServerOptions({ views: { port: 3082 } }),

  // never change the app name, it will result in a new stack!
  defineQpqjsService(QpqjsServiceEnum.Admin, __dirname, '../../../../../../dist/apps/qpqjs/services/admin/service'),

  // The project's public addresses, kept and read in the admin console: conduct@ is the code
  // of conduct's contact, contact@ is general contact. Any console admin can read both.
  // Kept until deleted: reports are not removed automatically.
  defineMailboxes(
    [
      { name: 'conduct', rootAddresses: ['conduct'] },
      { name: 'contact', rootAddresses: ['contact'] },
    ],
    {
      routeAuthSettings: { userDirectoryName: ADMIN_USER_DIRECTORY_NAME },
      retentionDays: null,
    },
  ),
];
