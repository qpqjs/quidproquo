import { AskResponse, AskResponseErrorType, AskResponseReturnType } from '../../types';

export function* askExecuteIf<T extends AskResponse<any>>(
  storyIterator: T | boolean,
  condition: boolean = true,
): AskResponse<AskResponseReturnType<T> | undefined, AskResponseErrorType<T>> {
  if (condition && !!storyIterator && typeof storyIterator === 'object') {
    return yield* storyIterator as AskResponse<AskResponseReturnType<T>, AskResponseErrorType<T>>;
  }

  return undefined;
}
