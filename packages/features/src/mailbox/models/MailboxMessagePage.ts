import { MailboxMessage } from './MailboxMessage';

/** One page of a mailbox listing, newest first. */
export type MailboxMessagePage = {
  items: MailboxMessage[];
  /** Pass back as `nextPageKey` for the next page; absent on the last one. */
  nextPageKey?: string;
};
