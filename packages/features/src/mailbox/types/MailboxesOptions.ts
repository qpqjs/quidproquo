import { Nullable } from '@qpqjs/core';
import { RouteAuthSettings } from '@qpqjs/webserver';

/** What defineMailboxes is given beside the mailboxes themselves. */
export type MailboxesOptions = {
  /**
   * Who may read: every mailbox route requires a signed-in user of this user directory.
   * There is no finer permission, so only hand it a directory whose every user may read
   * every mailbox.
   */
  routeAuthSettings: RouteAuthSettings;

  /**
   * Days a message is kept before it is deleted automatically, or null to keep every message
   * until someone deletes it. Required, so that keeping personal mail forever is a choice made
   * in the config and never a default.
   */
  retentionDays: Nullable<number>;

  /**
   * What happens to the stored mail when the mailboxes leave the config: false keeps the index
   * store and the drive, true deletes them and every message. Left out, they follow the
   * service's data store removal policy like any other store and drive.
   */
  deleteOnRemove?: boolean;

  /** Root of the mailbox routes. Defaults to `/mailbox`. */
  basePath?: `/${string}`;
  version?: number;
};
