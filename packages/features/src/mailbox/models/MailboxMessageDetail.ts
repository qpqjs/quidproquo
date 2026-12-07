import { MailboxMessage } from './MailboxMessage';
import { MailboxMessageBody } from './MailboxMessageBody';

/** One message with its bodies, as the read route returns it. */
export type MailboxMessageDetail = MailboxMessage & MailboxMessageBody;
