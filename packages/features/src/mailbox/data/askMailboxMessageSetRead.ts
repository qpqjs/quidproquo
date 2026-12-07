import { askKeyValueStoreUpdatePartialProperties, AskResponse } from '@qpqjs/core';

import { MAILBOX_MESSAGE_STORE } from '../constants/MAILBOX_MESSAGE_STORE';
import { MailboxMessage } from '../models/MailboxMessage';

/** Sets a message's read flag and nothing else, so its expiry and the rest of the row are untouched. */
export function* askMailboxMessageSetRead(id: string, read: boolean): AskResponse<MailboxMessage> {
  return yield* askKeyValueStoreUpdatePartialProperties<MailboxMessage, 'id'>(MAILBOX_MESSAGE_STORE, 'id', { id, read });
}
