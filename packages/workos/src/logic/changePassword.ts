import { checkWorkOsPassword } from './utils/checkWorkOsPassword';
import { decodeWorkOsAccessTokenUnverified } from './utils/decodeWorkOsAccessTokenUnverified';
import { getWorkOsUserById } from './utils/getWorkOsUserById';
import { listWorkOsActiveSessionIds } from './utils/listWorkOsActiveSessionIds';
import { requestWorkOs } from './utils/requestWorkOs';
import { revokeWorkOsSession } from './utils/revokeWorkOsSession';
import { WorkOsUser } from './types';

/**
 * Changes a password for someone who knows the old one, and ends their sessions everywhere else. Only pass an access
 * token that has already been checked.
 */
export const changePassword = async (
  apiKey: string,
  clientId: string,
  userId: string,
  checkedAccessToken: string,
  oldPassword: string,
  newPassword: string,
): Promise<void> => {
  const { email } = await getWorkOsUserById(apiKey, userId);
  await checkWorkOsPassword(apiKey, clientId, email, oldPassword);

  await requestWorkOs<WorkOsUser>(apiKey, 'PUT', `/user_management/users/${encodeURIComponent(userId)}`, { password: newPassword });

  const currentSessionId = decodeWorkOsAccessTokenUnverified(checkedAccessToken)?.sid;
  const otherSessionIds = (await listWorkOsActiveSessionIds(apiKey, userId)).filter((sessionId) => sessionId !== currentSessionId);

  await Promise.all(otherSessionIds.map((sessionId) => revokeWorkOsSession(apiKey, sessionId)));
};
