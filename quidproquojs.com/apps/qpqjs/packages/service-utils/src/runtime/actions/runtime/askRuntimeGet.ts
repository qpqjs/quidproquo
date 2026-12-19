import { createActionRequester } from 'quidproquo';

import { RuntimeActionType } from './RuntimeActionType';
import { RuntimeGetResult } from './types';

export const askRuntimeGet = createActionRequester<RuntimeGetResult>()({
  actionType: RuntimeActionType.Get,
});
