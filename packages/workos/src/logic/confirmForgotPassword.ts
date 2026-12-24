import { AuthenticateUserResponse } from '@qpqjs/core';

import { requestWorkOs } from './utils/requestWorkOs';
import { authenticateUser } from './authenticateUser';
import { WorkOsUser } from './types';

/** Sets a new password with the token from a reset link, then logs its owner in. WorkOS ends their other sessions. */
export const confirmForgotPassword = async (apiKey: string, clientId: string, token: string, password: string): Promise<AuthenticateUserResponse> => {
  const { user } = await requestWorkOs<{ user: WorkOsUser }>(apiKey, 'POST', '/user_management/password_reset/confirm', {
    token,
    new_password: password,
  });

  return authenticateUser(apiKey, clientId, user.email, password);
};
