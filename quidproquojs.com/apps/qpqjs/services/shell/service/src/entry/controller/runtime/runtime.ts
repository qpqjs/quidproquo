import { dynamicRoute } from '@qpqjs/features';
import { AskResponse, HTTPEvent, HTTPEventResponse, qpqWebServerUtils } from 'quidproquo';

import { askRuntimeDescribe } from '../../../logic/runtime';

export const runtime = dynamicRoute(['GET', '/runtime'], function* getRuntime(event: HTTPEvent): AskResponse<HTTPEventResponse> {
  const description = yield* askRuntimeDescribe();

  return qpqWebServerUtils.toJsonEventResponse(description);
});
