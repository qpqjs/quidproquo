import { askFileReadObjectJson, AskResponse } from '@qpqjs/core';

import { MAILBOX_DRIVE } from '../constants/MAILBOX_DRIVE';
import { MailboxMessageBody } from '../models/MailboxMessageBody';
import { MailboxMessageDetail } from '../models/MailboxMessageDetail';
import { askMailboxRedactBody } from './askMailboxRedactBody';
import { askMailboxRequireMessage } from './askMailboxRequireMessage';
import { mailboxMessageBodyPath } from './mailboxMessageBodyPath';

/** One message with its bodies. The bodies are marked sensitive before they are returned. */
export function* askMailboxReadMessage(mailbox: string, id: string): AskResponse<MailboxMessageDetail> {
  const message = yield* askMailboxRequireMessage(mailbox, id);

  const body = yield* askFileReadObjectJson<MailboxMessageBody>(MAILBOX_DRIVE, mailboxMessageBodyPath(mailbox, id));
  yield* askMailboxRedactBody(body);

  return { ...message, text: body.text, html: body.html };
}
