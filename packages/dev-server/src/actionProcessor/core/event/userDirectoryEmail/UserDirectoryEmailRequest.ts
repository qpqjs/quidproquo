import { UserDirectoryEmailSendEvent } from '@qpqjs/webserver';

/**
 * A request, published on the dev server event bus, for a user directory to email a code. It names
 * the directory by the service that owns it, because the service asking for the code need not be
 * the one that owns the directory and its send function.
 */
export type UserDirectoryEmailRequest = {
  /** The service that owns the directory. */
  serviceName: string;

  /** The directory's name in the service that owns it. */
  directoryName: string;

  record: UserDirectoryEmailSendEvent;
};
