import { defineVersionedRoute } from '@qpqjs/features';
import { defineActionProcessors, QPQConfig } from 'quidproquo';

/**
 * A public `GET /v1/runtime` route on the service, reporting the node and v8 versions its lambda runs on, with the
 * Runtime action processors it needs. The docs site's changelog page reads it from the services pinned to each node
 * version, so the page shows what AWS is actually running for each `defineJavascriptRuntime` choice.
 */
export const defineRuntimeRoute = (): QPQConfig => [
  defineActionProcessors({
    basePath: __dirname,
    relativePath: '../actionProcessor/runtime/getRuntimeActionProcessor',
    functionName: 'getRuntimeActionProcessor',
  }),

  defineVersionedRoute('GET', '/runtime', {
    basePath: __dirname,
    relativePath: '../entry/getRuntime',
    functionName: 'getRuntime',
  }),
];
