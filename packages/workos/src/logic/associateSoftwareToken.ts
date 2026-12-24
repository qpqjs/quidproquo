import { AssociateSoftwareTokenResult } from '@qpqjs/core';

import { InvalidPendingLoginError } from './utils/InvalidPendingLoginError';
import { openPendingLogin } from './utils/openPendingLogin';
import { requestWorkOs } from './utils/requestWorkOs';
import { sealPendingLogin } from './utils/sealPendingLogin';
import { WorkOsAuthenticationFactor } from './types';

/**
 * Enrols an authenticator app for a login that has to set one up first. Answers the secret to show the user, and the
 * session their first code goes with. Refuses a login that is only waiting for a code.
 */
export const associateSoftwareToken = async (apiKey: string, clientId: string, session: string): Promise<AssociateSoftwareTokenResult> => {
  const pendingLogin = openPendingLogin(apiKey, clientId, session);

  if (!('enrolUserId' in pendingLogin)) {
    throw new InvalidPendingLoginError();
  }

  const { pendingToken, expiresAt, enrolUserId } = pendingLogin;
  const { authentication_factor: factor, authentication_challenge: challenge } = await requestWorkOs<WorkOsAuthenticationFactor>(
    apiKey,
    'POST',
    `/user_management/users/${encodeURIComponent(enrolUserId)}/auth_factors`,
    { type: 'totp' },
  );

  return {
    secretCode: factor.totp.secret,
    session: sealPendingLogin(apiKey, clientId, { pendingToken, expiresAt, challengeId: challenge.id }),
  };
};
