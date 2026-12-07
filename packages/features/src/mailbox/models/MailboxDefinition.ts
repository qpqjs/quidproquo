/** One mailbox an app declares with defineMailboxes. */
export type MailboxDefinition = {
  /** The mailbox's name: lower-case letters, digits and hyphens. Part of resource names and route paths. */
  name: string;
  /** Local parts the mailbox receives at the site root (`['support']` for `support@example.com`). */
  rootAddresses: string[];
};
