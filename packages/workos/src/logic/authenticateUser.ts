import { AuthenticateUserResponse } from '@qpqjs/core';

import { requestWorkOsAuthentication } from './utils/requestWorkOsAuthentication';
import { toAuthenticateUserResponse } from './utils/toAuthenticateUserResponse';

/** Logs a user in with their email and password. */
export const authenticateUser = async (apiKey: string, clientId: string, email: string, password: string): Promise<AuthenticateUserResponse> =>
  toAuthenticateUserResponse(await requestWorkOsAuthentication(apiKey, clientId, 'password', { email, password }));
