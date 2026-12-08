import { Nullable, QPQError, StoryResult } from '@qpqjs/core';
import { UserDirectoryEmailKind } from '@qpqjs/webserver';

import { USER_DIRECTORY_EMAIL_BUS_EVENT } from '../../actionProcessor/core/event/userDirectoryEmail/USER_DIRECTORY_EMAIL_BUS_EVENT';
import { UserDirectoryEmailRequest } from '../../actionProcessor/core/event/userDirectoryEmail/UserDirectoryEmailRequest';
import { eventBus } from '../eventBus';
import { createDevEmailCode } from './createDevEmailCode';
import { DevUserDirectory } from './devAuth';

/**
 * Asks a user directory to email a made up code, the local stand in for the user pool calling the
 * directory's send function. Resolves to the send's error, or null when the email went out or the
 * directory has no send function (then nothing is sent locally, as before).
 */
export const sendDevUserDirectoryEmail = async (
  userDirectory: DevUserDirectory,
  kind: UserDirectoryEmailKind,
  email: string,
): Promise<Nullable<QPQError>> => {
  // Nothing is listening when the dev server runs without the plugin (a migration run, say), and a
  // request nobody answers would never resolve.
  if (eventBus.listenerCount(USER_DIRECTORY_EMAIL_BUS_EVENT) === 0) {
    return null;
  }

  const request: UserDirectoryEmailRequest = {
    serviceName: userDirectory.serviceName,
    directoryName: userDirectory.directoryName,
    record: { kind, code: createDevEmailCode(), email, username: email, userAttributes: { email } },
  };

  const response: Nullable<StoryResult<unknown[], void>> = await eventBus.publishAndWaitForResponse(USER_DIRECTORY_EMAIL_BUS_EVENT, request);

  return response?.error ?? null;
};
