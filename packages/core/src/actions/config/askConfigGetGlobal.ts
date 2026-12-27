import { createActionRequester } from '../../logic/actions/createActionRequester';
import { StoryErrorTypeOf } from '../../types/StoryErrorTypeOf';
import { AskResponse } from '../../types/StorySession';
import { ConfigActionType } from './ConfigActionType';

export const askConfigGetGlobalBase = createActionRequester<unknown>()({
  actionType: ConfigActionType.GetGlobal,
  getPayload: (globalName: string) => ({ globalName }),
});

// The stored global's type is only known to the caller, so the base returns unknown
// and this story casts it to what the caller declared.
export function* askConfigGetGlobal<T>(globalName: string): AskResponse<T, StoryErrorTypeOf<typeof askConfigGetGlobalBase>> {
  return (yield* askConfigGetGlobalBase(globalName)) as T;
}
