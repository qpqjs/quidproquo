import { WorkOsAuthentication } from '../types';
import { requestWorkOs } from './requestWorkOs';

/** Asks WorkOS for tokens, with whatever the grant needs. */
export const requestWorkOsAuthentication = (
  apiKey: string,
  clientId: string,
  grantType: string,
  grant: Record<string, string>,
): Promise<WorkOsAuthentication> =>
  requestWorkOs<WorkOsAuthentication>(apiKey, 'POST', '/user_management/authenticate', {
    client_id: clientId,
    client_secret: apiKey,
    grant_type: grantType,
    ...grant,
  });
