import { createActionRequester } from 'quidproquo';

import { RuntimeActionType } from './RuntimeActionType';
import { RuntimeGetVersionResult } from './types';

export const askRuntimeGetVersion = createActionRequester<RuntimeGetVersionResult>()({
  actionType: RuntimeActionType.GetVersion,
});
