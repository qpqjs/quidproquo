import { askConfigGetGlobal, AskResponse, Nullable } from '@qpqjs/core';
import { EmailReceivedEvent, EmailReceivedEventResponse } from '@qpqjs/webserver';

import { MAILBOX_NAME_GLOBAL } from '../../constants/MAILBOX_NAME_GLOBAL';
import { MAILBOX_RETENTION_DAYS_GLOBAL } from '../../constants/MAILBOX_RETENTION_DAYS_GLOBAL';
import { askMailboxStoreMessage } from '../../logic/askMailboxStoreMessage';

/** A mailbox receiver's onEmail: keep the message in the mailbox the receiver belongs to. */
export function* onMailboxEmail({ message }: EmailReceivedEvent): AskResponse<EmailReceivedEventResponse> {
  const mailbox = yield* askConfigGetGlobal<string>(MAILBOX_NAME_GLOBAL);
  const retentionDays = yield* askConfigGetGlobal<Nullable<number>>(MAILBOX_RETENTION_DAYS_GLOBAL);

  yield* askMailboxStoreMessage(mailbox, retentionDays, message);
}
