import { askKeyValueStoreQuery, KeyValueStoreQueryOptions, KvsQueryOperation } from '../../actions';
import { AskResponse, StoryErrorTypeOf } from '../../types';
import { askPagedDataDrain } from '../paging/askPagedDataDrain';

type KeyValueStoreQueryAllOptions = Omit<KeyValueStoreQueryOptions, 'nextPageKey'>;

export function* askKeyValueStoreQueryAll<T>(
  keyValueStoreName: string,
  keyCondition: KvsQueryOperation,
  options?: KeyValueStoreQueryAllOptions,
): AskResponse<T[], StoryErrorTypeOf<typeof askKeyValueStoreQuery>> {
  const { items } = yield* askPagedDataDrain(function* askQueryPage(nextPageKey?: string) {
    return yield* askKeyValueStoreQuery<T>(keyValueStoreName, keyCondition, { ...(options || {}), nextPageKey });
  });

  return items;
}
