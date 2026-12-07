import { EmailMessageAddress, EmailMessageAuthentication } from '@qpqjs/webserver';

import { MailboxAttachment } from './MailboxAttachment';

/**
 * The index row for one stored message: everything a listing shows. The bodies and attachments
 * are on the mailbox drive, so a listing never loads them.
 */
export type MailboxMessage = {
  /** A sortable id made on arrival, so id order is arrival order. */
  id: string;
  mailbox: string;
  receivedAt: string;

  /** What the sender claims. Only `authentication` is evidence of who actually sent it. */
  from: EmailMessageAddress[];
  to: EmailMessageAddress[];
  cc: EmailMessageAddress[];
  replyTo: EmailMessageAddress[];
  /** The addresses the mail provider delivered to. */
  recipients: string[];
  subject: string;
  /** The date the sender's mail program stamped, when it gave one. */
  sentAt?: string;

  authentication: EmailMessageAuthentication;

  hasText: boolean;
  hasHtml: boolean;
  attachments: MailboxAttachment[];

  read: boolean;

  /** Expiry as seconds since 1970, set when the mailbox has a retention period. Absent means kept until deleted. */
  ttl?: number;
};
