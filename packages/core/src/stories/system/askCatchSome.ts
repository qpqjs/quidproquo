import { askThrowError } from '../../actions/error/askThrowError';
import { findCatchHandler } from '../../logic/error/findCatchHandler';
import {
  AskResponse,
  AskResponseErrorType,
  AskResponseReturnType,
  CatchHandlersErrorType,
  CatchHandlersHandledType,
  CatchHandlersReturnType,
  CatchSomeHandlers,
  NoOtherHandlers,
} from '../../types';
import { askCatch } from './askCatch';

/**
 * Runs a story and hands the errors you list to their handlers. Every other error is thrown again unchanged.
 * The errors left for the caller are the unhandled ones plus whatever the handlers throw.
 */
export function askCatchSome<TStory extends AskResponse<any>, THandlers extends CatchSomeHandlers<AskResponseErrorType<TStory>>>(
  storyIterator: TStory,
  handlers: THandlers & NoOtherHandlers<THandlers, CatchSomeHandlers<AskResponseErrorType<TStory>>>,
): AskResponse<
  AskResponseReturnType<TStory> | CatchHandlersReturnType<THandlers>,
  Exclude<AskResponseErrorType<TStory>, CatchHandlersHandledType<THandlers>> | CatchHandlersErrorType<THandlers>
>;
export function* askCatchSome(storyIterator: AskResponse<any>, handlers: object): AskResponse<any> {
  const outcome = yield* askCatch(storyIterator);
  if (outcome.success) {
    return outcome.result;
  }

  const { errorType, errorText, errorStack } = outcome.error;
  const askHandle = findCatchHandler(handlers, errorType);
  if (!askHandle) {
    return yield* askThrowError(errorType, errorText, errorStack);
  }

  return yield* askHandle(outcome.error);
}
