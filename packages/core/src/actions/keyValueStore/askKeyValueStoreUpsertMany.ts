import { createActionRequester } from '../../logic/actions/createActionRequester';
import { StoryErrorTypeOf } from '../../types/StoryErrorTypeOf';
import { AskResponse } from '../../types/StorySession';
import { KeyValueStoreActionType } from './KeyValueStoreActionType';
import { KvsItemRecord } from './types';

export type KeyValueStoreUpsertManyOptions = {
  // Conditional batch insert: only write when NO item in the batch has an
  // existing key, and write ALL of them or none. The batch becomes a
  // transaction on every runtime (DynamoDB TransactWriteItems, a SQLite
  // transaction locally), so a losing concurrent writer gets the namespaced
  // Conflict with nothing landed - the batch primitive for claiming a run of
  // consecutive slots in an append-only log.
  ifNotExists?: boolean;

  // Composed into each item's partition key value by the processor; requires a string-typed partition key.
  scope?: string;
};

export const askKeyValueStoreUpsertManyBase = createActionRequester<void>()({
  actionType: KeyValueStoreActionType.UpsertMany,
  errorTypes: [
    'Throttled', // the store is throttling or failed internally; transient
    'ResourceNotFound', // the underlying table does not exist
    'InvalidScope', // scope is malformed or the store's partition key is not string-typed
    'StoreNotFound', // the store is not declared in the qpq config (misconfiguration)
    // Two items in one batch share a primary key. Rejected up front on every
    // runtime, before anything is written: a store that writes in chunks would
    // otherwise let the later duplicate silently win depending on item position,
    // and the outcome would never reproduce locally.
    'DuplicateKey',
    // A conditional (ifNotExists) batch lost to an existing item; none of the batch was
    // written. Final: a slot is taken. Namespaced, not ErrorTypeEnum.Conflict, so retry
    // logic can target the write race specifically without also catching domain-level conflicts.
    'Conflict',
    // Another write holds one of the batch's items right now; none of the batch was
    // written. Transient: retry.
    'WriteContention',
  ],
  getPayload: (keyValueStoreName: string, items: KvsItemRecord[], options?: KeyValueStoreUpsertManyOptions) => ({
    keyValueStoreName,
    items,
    options,
  }),
});

// Generic so callers can pin the item shape they are writing at the call site.
function* askKeyValueStoreUpsertManyTyped<KvsItem>(
  keyValueStoreName: string,
  items: KvsItem[],
  options?: KeyValueStoreUpsertManyOptions,
): AskResponse<void, StoryErrorTypeOf<typeof askKeyValueStoreUpsertManyBase>> {
  return yield* askKeyValueStoreUpsertManyBase(keyValueStoreName, items as KvsItemRecord[], options);
}

/** Carries the base requester's `errorType` catalog so callers can match on it. */
export const askKeyValueStoreUpsertMany = Object.assign(askKeyValueStoreUpsertManyTyped, { errorType: askKeyValueStoreUpsertManyBase.errorType });
