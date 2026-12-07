import { AskResponse, askThrowError, ErrorTypeEnum } from '@qpqjs/core';

import { askMailboxMessageGet } from '../data/askMailboxMessageGet';
import { MailboxMessage } from '../models/MailboxMessage';

/**
 * The message with this id, only if it is in this mailbox. An id from another mailbox is
 * NotFound, exactly like one that does not exist, so a path can never reach across mailboxes.
 */
export function* askMailboxRequireMessage(mailbox: string, id: string): AskResponse<MailboxMessage> {
  const message = yield* askMailboxMessageGet(id);

  if (!message || message.mailbox !== mailbox) {
    return yield* askThrowError(ErrorTypeEnum.NotFound, 'No such message in this mailbox.');
  }

  return message;
}
