import { askConfigGetGlobal, AskResponse, Nullable } from '@qpqjs/core';
import { EmailReceivedEvent, EmailReceivedEventResponse } from '@qpqjs/webserver';

import { MAILBOX_NAME_GLOBAL } from '../../constants/MAILBOX_NAME_GLOBAL';
import { MAILBOX_RETENTION_DAYS_GLOBAL } from '../../constants/MAILBOX_RETENTION_DAYS_GLOBAL';
import { MAILBOX_ROOT_ADDRESSES_GLOBAL } from '../../constants/MAILBOX_ROOT_ADDRESSES_GLOBAL';
import { askMailboxAddresses } from '../../logic/askMailboxAddresses';
import { askMailboxStoreMessage } from '../../logic/askMailboxStoreMessage';
import { isMailboxRecipient } from '../../logic/isMailboxRecipient';

/**
 * A mailbox receiver's onEmail: keep the message in the mailbox the receiver belongs to, when
 * it was delivered to one of the mailbox's own addresses. Anything else the receiver is handed
 * (mail for some other address at the app's receiving domain) is dropped and nothing is stored.
 */
export function* onMailboxEmail({ message }: EmailReceivedEvent): AskResponse<EmailReceivedEventResponse> {
  const rootAddresses = yield* askConfigGetGlobal<string[]>(MAILBOX_ROOT_ADDRESSES_GLOBAL);
  const mailboxAddresses = yield* askMailboxAddresses(rootAddresses);

  if (!isMailboxRecipient(mailboxAddresses, message.recipients)) {
    return;
  }

  const mailbox = yield* askConfigGetGlobal<string>(MAILBOX_NAME_GLOBAL);
  const retentionDays = yield* askConfigGetGlobal<Nullable<number>>(MAILBOX_RETENTION_DAYS_GLOBAL);

  yield* askMailboxStoreMessage(mailbox, retentionDays, message);
}
