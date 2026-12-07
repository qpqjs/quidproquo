import { askFileDelete, AskResponse } from '@qpqjs/core';

import { MAILBOX_DRIVE } from '../constants/MAILBOX_DRIVE';
import { askMailboxMessageDelete } from '../data/askMailboxMessageDelete';
import { askMailboxRequireMessage } from './askMailboxRequireMessage';
import { mailboxAttachmentPath } from './mailboxAttachmentPath';
import { mailboxMessageBodyPath } from './mailboxMessageBodyPath';

/**
 * Deletes one message for good: its files first, then its index row, so a failure part way
 * leaves the message still listed and deletable again rather than files nobody can find.
 */
export function* askMailboxDeleteMessage(mailbox: string, id: string): AskResponse<void> {
  const message = yield* askMailboxRequireMessage(mailbox, id);

  yield* askFileDelete(MAILBOX_DRIVE, [
    mailboxMessageBodyPath(mailbox, id),
    ...message.attachments.map((attachment) => mailboxAttachmentPath(mailbox, id, attachment.index)),
  ]);

  yield* askMailboxMessageDelete(id);
}
