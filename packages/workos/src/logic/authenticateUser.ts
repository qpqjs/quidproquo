import { AuthenticateUserResponse } from '@qpqjs/core';

import { completeLogin } from './utils/completeLogin';
import { requestWorkOsAuthentication } from './utils/requestWorkOsAuthentication';

/** Logs a user in with their email and password. Answers tokens, or the second factor they still have to pass. */
export const authenticateUser = (apiKey: string, clientId: string, email: string, password: string): Promise<AuthenticateUserResponse> =>
  completeLogin(apiKey, clientId, requestWorkOsAuthentication(apiKey, clientId, 'password', { email, password }));
