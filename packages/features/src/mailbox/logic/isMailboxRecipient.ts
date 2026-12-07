/**
 * Whether a message was delivered to one of a mailbox's own addresses. A mailbox's receiver is
 * also handed mail for any address at the app's receiving domain, which is not the mailbox's to
 * keep. Matched on the whole address, so the same name at another host does not count.
 */
export const isMailboxRecipient = (mailboxAddresses: string[], recipients: string[]): boolean =>
  recipients.some((recipient) => mailboxAddresses.includes(recipient.trim().toLowerCase()));
