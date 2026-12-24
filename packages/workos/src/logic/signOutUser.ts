import { listWorkOsActiveSessionIds } from './utils/listWorkOsActiveSessionIds';
import { revokeWorkOsSession } from './utils/revokeWorkOsSession';

/** Ends every session a user has open. */
export const signOutUser = async (apiKey: string, userId: string): Promise<void> => {
  const sessionIds = await listWorkOsActiveSessionIds(apiKey, userId);

  await Promise.all(sessionIds.map((sessionId) => revokeWorkOsSession(apiKey, sessionId)));
};
