import { askThrowError } from '../../actions/error/askThrowError';
import { findCatchHandler } from '../../logic/error/findCatchHandler';
import {
  AskResponse,
  AskResponseErrorType,
  AskResponseReturnType,
  CatchAllHandlers,
  CatchHandlersErrorType,
  CatchHandlersReturnType,
  ErrorTypeEnum,
  NoOtherHandlers,
} from '../../types';
import { askCatch } from './askCatch';

/**
 * Runs a story with a handler for every error it can fail with; a missing one is a compile error. A handler may
 * throw, the same error or another. An error no action declared goes to the `GenericError` handler.
 */
export function askCatchAll<TStory extends AskResponse<any>, THandlers extends CatchAllHandlers<AskResponseErrorType<TStory>>>(
  storyIterator: TStory,
  handlers: THandlers & NoOtherHandlers<THandlers, CatchAllHandlers<AskResponseErrorType<TStory>>>,
): AskResponse<AskResponseReturnType<TStory> | CatchHandlersReturnType<THandlers>, CatchHandlersErrorType<THandlers>>;
export function* askCatchAll(storyIterator: AskResponse<any>, handlers: object): AskResponse<any> {
  const outcome = yield* askCatch(storyIterator);
  if (outcome.success) {
    return outcome.result;
  }

  const { errorType, errorText, errorStack } = outcome.error;
  const askHandle = findCatchHandler(handlers, errorType) ?? findCatchHandler(handlers, ErrorTypeEnum.GenericError);

  // Only reachable from untyped code: the types require a GenericError handler.
  if (!askHandle) {
    return yield* askThrowError(errorType, errorText, errorStack);
  }

  return yield* askHandle(outcome.error);
}
