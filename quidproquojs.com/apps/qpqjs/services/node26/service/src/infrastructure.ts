import { QpqjsServiceEnum } from '@qpqjs/constants';
import { defineDevServerOptions } from '@qpqjs/dev-server/config';
import { defineQpqjsService, defineRuntimeRoute } from '@qpqjs/service-utils';
import { defineJavascriptRuntime, JavascriptRuntimeVersion } from 'quidproquo';

// node26 exists to report what AWS runs for JavascriptRuntimeVersion.Node26: its
// only route is GET /v1/runtime, which the docs site's changelog page reads.
// Lambda's runtimes are evergreen (minor and patch versions move under us), so
// this is how we know the exact node version deployed qpq apps run on.
export default [
  defineDevServerOptions({ views: { port: 3086 } }),

  // never change the app name, it will result in a new stack!
  defineQpqjsService(QpqjsServiceEnum.Node26, __dirname, '../../../../../../dist/apps/qpqjs/services/node26/service'),

  defineJavascriptRuntime({ runtimeVersion: JavascriptRuntimeVersion.Node26 }),

  defineRuntimeRoute(),
];
