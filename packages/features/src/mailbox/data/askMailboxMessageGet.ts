import { askKeyValueStoreGet, AskResponse, Nullable } from '@qpqjs/core';

import { MAILBOX_MESSAGE_STORE } from '../constants/MAILBOX_MESSAGE_STORE';
import { MailboxMessage } from '../models/MailboxMessage';

/** One message's index row by id, from whichever mailbox holds it, or null. */
export function* askMailboxMessageGet(id: string): AskResponse<Nullable<MailboxMessage>> {
  return yield* askKeyValueStoreGet<MailboxMessage>(MAILBOX_MESSAGE_STORE, id);
}
