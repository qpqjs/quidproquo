import { askKeyValueStoreUpsert, AskResponse } from '@qpqjs/core';

import { MAILBOX_MESSAGE_STORE } from '../constants/MAILBOX_MESSAGE_STORE';
import { MailboxMessage } from '../models/MailboxMessage';

/** Writes a new message's index row. Never overwrites: an id is only ever used once. */
export function* askMailboxMessageInsert(message: MailboxMessage): AskResponse<void> {
  yield* askKeyValueStoreUpsert<MailboxMessage>(MAILBOX_MESSAGE_STORE, message, { ifNotExists: true });
}
