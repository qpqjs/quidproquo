import { askConfigGetGlobal, AskResponse, askThrowError, ErrorTypeEnum } from '@qpqjs/core';

import { MAILBOX_DEFINITIONS_GLOBAL } from '../constants/MAILBOX_DEFINITIONS_GLOBAL';
import { MailboxDefinition } from '../models/MailboxDefinition';

/**
 * The mailbox routes' gate, and the one place the read rule lives. Today the rule is the
 * route's own auth: any signed-in user of the configured user directory. Returns the declared
 * mailbox the path names, so a request can never read under a name that was not declared.
 */
export function* askMailboxRequest(mailboxName: string): AskResponse<MailboxDefinition> {
  const mailboxes = yield* askConfigGetGlobal<MailboxDefinition[]>(MAILBOX_DEFINITIONS_GLOBAL);

  const mailbox = mailboxes.find((candidate) => candidate.name === mailboxName);
  if (!mailbox) {
    return yield* askThrowError(ErrorTypeEnum.NotFound, 'No such mailbox.');
  }

  return mailbox;
}
