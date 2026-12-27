import { AskResponse, QpqPagedData } from '../../types';
import { PagedDataDrainOptions } from './PagedDataDrainOptions';

// The one page loop. Walks `askPage` from the start key until it answers no next page (or the
// caller says stop) and returns everything collected. `nextPageKey` on the result is undefined
// when the walk ran to the end, which is the normal case.
export function* askPagedDataDrain<T, TErrorType extends string = string>(
  askPage: (nextPageKey?: string) => AskResponse<QpqPagedData<T>, TErrorType>,
  options?: PagedDataDrainOptions<T, TErrorType>,
): AskResponse<QpqPagedData<T>, TErrorType> {
  const items: T[] = [];
  let nextPageKey: string | undefined = options?.startPageKey;

  do {
    const page: QpqPagedData<T> = yield* askPage(nextPageKey);

    items.push(...page.items);
    nextPageKey = page.nextPageKey;

    if (nextPageKey && options?.askShouldContinue && !(yield* options.askShouldContinue(items))) {
      break;
    }
  } while (nextPageKey);

  return { items, nextPageKey };
}
