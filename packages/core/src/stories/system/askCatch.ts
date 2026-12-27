import { Action, AskResponse, AskResponseErrorType, AskResponseReturnType, EitherActionResult, ErrorTypeEnum } from '../../types';

/**
 * Runs a story and returns its outcome as a value, so none of its errors reach the caller. The optional
 * finally story always runs, and only its errors can still escape.
 */
export function* askCatch<T extends AskResponse<any>, TFinally extends AskResponse<any> = AskResponse<any, never>>(
  storyIterator: T,
  finallyIterator?: TFinally,
): AskResponse<EitherActionResult<AskResponseReturnType<T>>, AskResponseErrorType<TFinally>> {
  try {
    let nextResult = storyIterator.next();

    while (!nextResult.done) {
      // Add returnErrors to the action, so we can "catch" errors
      const action: Action<any> = nextResult.value;
      const nextInput: EitherActionResult<any> = yield {
        ...action,
        returnErrors: true,
      };

      // If there is an error, and no child askCatch, return the error
      if (nextInput.success === false && !nextResult.value.returnErrors) {
        return nextInput;
      }

      // Continue executing the story
      // If there is a child askCatch, then pass down the either result
      // otherwise just pass down the result as we would expect.
      nextResult = storyIterator.next(nextResult.value.returnErrors ? nextInput : nextInput.result);
    }

    return {
      success: true,
      result: nextResult.value,
    };
  } catch (e: unknown) {
    // Same rule as the runtime: the thrown message is for the logs (errorStack), callers get a generic text.
    const errorName = e instanceof Error && e.name ? ` [${e.name}]` : '';
    return {
      success: false,
      error: {
        errorType: ErrorTypeEnum.GenericError,
        errorText: `An unexpected error occurred${errorName}.`,
        errorStack: e instanceof Error ? e.stack : undefined,
      },
    };
  } finally {
    if (finallyIterator) {
      yield* finallyIterator as AskResponse<any, AskResponseErrorType<TFinally>>;
    }
  }
}
