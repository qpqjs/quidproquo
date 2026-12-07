import { askRedactString, AskResponse } from '@qpqjs/core';

import { MailboxMessageBody } from '../models/MailboxMessageBody';

/**
 * Marks a message's bodies as sensitive in this story's log, so the log viewer never shows what
 * a mailbox holds. Call it in every story that handles a body, before anything else can fail.
 */
export function* askMailboxRedactBody(body: MailboxMessageBody): AskResponse<void> {
  if (body.text) {
    yield* askRedactString(body.text);
  }

  if (body.html) {
    yield* askRedactString(body.html);
  }
}
