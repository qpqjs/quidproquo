import { AskResponse, HTTPEvent, HTTPEventResponse, qpqWebServerUtils } from 'quidproquo';

import { askRuntimeDescribe } from '../logic/runtime';

/** GET /v1/runtime: which runtime and engine this service's lambda runs, at which versions. */
export function* getRuntime(event: HTTPEvent): AskResponse<HTTPEventResponse> {
  const description = yield* askRuntimeDescribe();

  return qpqWebServerUtils.toJsonEventResponse(description);
}
