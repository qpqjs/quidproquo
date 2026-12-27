import { createActionRequester } from '../../logic/actions/createActionRequester';
import { StoryErrorTypeOf } from '../../types/StoryErrorTypeOf';
import { AskResponse } from '../../types/StorySession';
import { KeyValueStoreActionType } from './KeyValueStoreActionType';

export type KeyValueStoreGetAllOptions = {
  // Enforced by the processor as a partition-key prefix filter; requires a string-typed partition key.
  scope?: string;
};

export const askKeyValueStoreGetAllBase = createActionRequester<unknown[]>()({
  actionType: KeyValueStoreActionType.GetAll,
  errorTypes: [
    'Throttled', // the store is throttling or failed internally; transient
    'ResourceNotFound', // the underlying table does not exist
    'InvalidScope', // scope is malformed or the store's partition key is not string-typed
    'StoreNotFound', // the store is not declared in the qpq config (misconfiguration)
  ],
  getPayload: (keyValueStoreName: string, options?: KeyValueStoreGetAllOptions) => ({ keyValueStoreName, options }),
});

// The stored item shape is only known to the caller, so the base returns unknown[] and
// this story casts it to what the caller declared.
function* askKeyValueStoreGetAllTyped<Value>(
  keyValueStoreName: string,
  options?: KeyValueStoreGetAllOptions,
): AskResponse<Value[], StoryErrorTypeOf<typeof askKeyValueStoreGetAllBase>> {
  return (yield* askKeyValueStoreGetAllBase(keyValueStoreName, options)) as Value[];
}

/** Carries the base requester's `errorType` catalog so callers can match on it. */
export const askKeyValueStoreGetAll = Object.assign(askKeyValueStoreGetAllTyped, { errorType: askKeyValueStoreGetAllBase.errorType });
