import { decodeWorkOsAccessTokenUnverified } from './decodeWorkOsAccessTokenUnverified';
import { requestWorkOsAuthentication } from './requestWorkOsAuthentication';
import { revokeWorkOsSession } from './revokeWorkOsSession';
import { WorkOsApiError } from './WorkOsApiError';

/**
 * Throws unless this is the user's password. WorkOS has no call for that, so this logs in with it and ends the session
 * straight away. Being asked for a second factor also means the password was right.
 */
export const checkWorkOsPassword = async (apiKey: string, clientId: string, email: string, password: string): Promise<void> => {
  try {
    const { access_token } = await requestWorkOsAuthentication(apiKey, clientId, 'password', { email, password });
    const sessionId = decodeWorkOsAccessTokenUnverified(access_token)?.sid;

    if (sessionId) {
      await revokeWorkOsSession(apiKey, sessionId);
    }
  } catch (error: unknown) {
    if (!(error instanceof WorkOsApiError) || !['mfa_challenge', 'mfa_enrollment'].includes(error.code ?? '')) {
      throw error;
    }
  }
};
