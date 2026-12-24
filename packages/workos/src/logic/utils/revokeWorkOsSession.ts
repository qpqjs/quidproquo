import { requestWorkOs } from './requestWorkOs';

/** Ends one session, so its refresh token stops working. */
export const revokeWorkOsSession = (apiKey: string, sessionId: string): Promise<void> =>
  requestWorkOs<void>(apiKey, 'POST', '/user_management/sessions/revoke', { session_id: sessionId });
