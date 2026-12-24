import { decodeWorkOsAccessTokenUnverified } from './utils/decodeWorkOsAccessTokenUnverified';
import { requestWorkOsAuthentication } from './utils/requestWorkOsAuthentication';
import { revokeWorkOsSession } from './utils/revokeWorkOsSession';

/**
 * Ends the session a refresh token belongs to. WorkOS revokes by session id, which is only in the access token, so the
 * refresh token is spent on a new one first.
 */
export const revokeRefreshToken = async (apiKey: string, clientId: string, refreshToken: string): Promise<void> => {
  const { access_token } = await requestWorkOsAuthentication(apiKey, clientId, 'refresh_token', { refresh_token: refreshToken });
  const sessionId = decodeWorkOsAccessTokenUnverified(access_token)?.sid;

  if (!sessionId) {
    throw new Error('WorkOS answered an access token with no session id');
  }

  await revokeWorkOsSession(apiKey, sessionId);
};
