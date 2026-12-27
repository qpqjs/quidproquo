import { createActionRequester } from '../../logic/actions/createActionRequester';
import { QPQError } from '../../types/ErrorTypeEnum';
import { AskResponse } from '../../types/StorySession';
import { ErrorActionType } from './ErrorActionType';

export const askThrowErrorBase = createActionRequester<never>()({
  actionType: ErrorActionType.ThrowError,
  getPayload: (errorType: QPQError['errorType'], errorText: QPQError['errorText'], errorStack?: QPQError['errorStack']) => ({
    errorType,
    errorText,
    errorStack,
  }),
});

/**
 * Ends the story with an error. Control never returns here, so `return yield* askThrowError(...)` type-checks in
 * any position. The error type is added to what the calling story can fail with.
 */
export function askThrowError<const TErrorType extends string>(
  errorType: TErrorType,
  errorText: QPQError['errorText'],
  errorStack?: QPQError['errorStack'],
): AskResponse<never, TErrorType>;
export function askThrowError<T>(
  errorType: QPQError['errorType'],
  errorText: QPQError['errorText'],
  errorStack?: QPQError['errorStack'],
): AskResponse<T>;
export function* askThrowError(
  errorType: QPQError['errorType'],
  errorText: QPQError['errorText'],
  errorStack?: QPQError['errorStack'],
): AskResponse<never> {
  return yield* askThrowErrorBase(errorType, errorText, errorStack);
}
