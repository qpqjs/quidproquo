import { askBatch } from '../../actions';
import { AskResponse, AskResponseErrorType, AskResponseReturnType } from '../../types';

export function* askRunParallel<T extends Array<AskResponse<any>>>(
  storyRuntimes: [...T],
): AskResponse<{ [K in keyof T]: AskResponseReturnType<T[K]> }, AskResponseErrorType<T[number]>> {
  // Begin executing the stories
  const storyProgress = storyRuntimes.map((input) => ({
    iterator: input,
    iteratorResult: input.next(),
  }));

  while (true) {
    const activeStoryProgress = storyProgress.filter((a) => !a.iteratorResult.done);
    if (activeStoryProgress.length === 0) {
      return storyProgress.map((a) => a.iteratorResult.value) as any;
    }

    const batchActions = activeStoryProgress.map((a) => a.iteratorResult.value);
    // askBatch only sees actions, so the stories' own errors are put back on its response.
    const actionResults = yield* askBatch(batchActions) as AskResponse<any[], AskResponseErrorType<T[number]>>;

    // continue each story with that new value
    for (const [i, storyIterator] of activeStoryProgress.entries()) {
      storyIterator.iteratorResult = storyIterator.iterator.next(actionResults[i]);
    }
  }
}
