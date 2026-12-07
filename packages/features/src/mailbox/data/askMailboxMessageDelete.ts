import { askKeyValueStoreDelete, AskResponse } from '@qpqjs/core';

import { MAILBOX_MESSAGE_STORE } from '../constants/MAILBOX_MESSAGE_STORE';

/** Removes a message's index row. */
export function* askMailboxMessageDelete(id: string): AskResponse<void> {
  yield* askKeyValueStoreDelete(MAILBOX_MESSAGE_STORE, id);
}
