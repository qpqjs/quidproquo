import { UserAttributes } from '@qpqjs/core';

import { UserDirectoryEmailKind } from './UserDirectoryEmailKind';

/**
 * One code a user directory needs emailed, handed to the directory's emailSender function. The
 * function builds the email for the kind and sends it; it returns nothing and throws when the send
 * failed. The runtime marks the code as redacted in the story's log before the function runs.
 */
export type UserDirectoryEmailSendEvent = {
  kind: UserDirectoryEmailKind;

  /** The code to send, ready to show to the user. */
  code: string;

  /** The address to send it to. */
  email: string;

  username: string;

  /** The account's attributes (name and so on), for the wording. */
  userAttributes: UserAttributes;
};
