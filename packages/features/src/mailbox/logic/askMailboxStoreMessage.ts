import {
  askDateNow,
  askFileWriteBinaryContents,
  askFileWriteObjectJson,
  askGuidNewSortable,
  askRedactString,
  AskResponse,
  Nullable,
} from '@qpqjs/core';
import { EmailMessage } from '@qpqjs/webserver';

import { base64ByteLength } from '../../eventDocAi/logic/base64ByteLength';
import { MAILBOX_DRIVE } from '../constants/MAILBOX_DRIVE';
import { askMailboxMessageInsert } from '../data/askMailboxMessageInsert';
import { MailboxAttachment } from '../models/MailboxAttachment';
import { MailboxMessage } from '../models/MailboxMessage';
import { MailboxMessageBody } from '../models/MailboxMessageBody';
import { askMailboxRedactBody } from './askMailboxRedactBody';
import { mailboxAttachmentPath } from './mailboxAttachmentPath';
import { mailboxExpiry } from './mailboxExpiry';
import { mailboxMessageBodyPath } from './mailboxMessageBodyPath';

/**
 * Keeps one received message: bodies and attachments onto the mailbox drive, then the index row.
 * The row is written last, so a message is only listed once everything it points at exists.
 * Attachments are stored as plain bytes with a neutral type, whatever the sender claimed.
 */
export function* askMailboxStoreMessage(mailbox: string, retentionDays: Nullable<number>, message: EmailMessage): AskResponse<MailboxMessage> {
  const body: MailboxMessageBody = { text: message.text, html: message.html };
  yield* askMailboxRedactBody(body);

  const id = yield* askGuidNewSortable();
  const receivedAt = yield* askDateNow();

  yield* askFileWriteObjectJson<MailboxMessageBody>(MAILBOX_DRIVE, mailboxMessageBodyPath(mailbox, id), body);

  const attachments: MailboxAttachment[] = [];
  for (const [index, attachment] of message.attachments.entries()) {
    yield* askRedactString(attachment.base64Data);

    yield* askFileWriteBinaryContents(MAILBOX_DRIVE, mailboxAttachmentPath(mailbox, id, index), {
      base64Data: attachment.base64Data,
      filename: `${index}`,
      mimetype: 'application/octet-stream',
    });

    attachments.push({
      index,
      filename: attachment.filename ?? `attachment-${index + 1}`,
      mimeType: attachment.mimeType,
      sizeBytes: base64ByteLength(attachment.base64Data),
    });
  }

  const stored: MailboxMessage = {
    id,
    mailbox,
    receivedAt,
    from: message.from,
    to: message.to,
    cc: message.cc,
    replyTo: message.replyTo,
    recipients: message.recipients,
    subject: message.subject,
    sentAt: message.date,
    authentication: message.authentication,
    hasText: !!message.text,
    hasHtml: !!message.html,
    attachments,
    read: false,
    ttl: mailboxExpiry(receivedAt, retentionDays),
  };

  yield* askMailboxMessageInsert(stored);

  return stored;
}
