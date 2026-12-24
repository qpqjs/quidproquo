import { AuthenticateUserResponse } from '@qpqjs/core';

import { completeLogin } from './utils/completeLogin';
import { InvalidPendingLoginError } from './utils/InvalidPendingLoginError';
import { openPendingLogin } from './utils/openPendingLogin';
import { requestWorkOsAuthentication } from './utils/requestWorkOsAuthentication';

/** Finishes a login with a code from an authenticator app, whether the app is new or was set up before. */
export const respondToMfaChallenge = async (
  apiKey: string,
  clientId: string,
  session: string,
  mfaCode: string,
): Promise<AuthenticateUserResponse> => {
  const pendingLogin = openPendingLogin(apiKey, clientId, session);

  if (!('challengeId' in pendingLogin)) {
    throw new InvalidPendingLoginError();
  }

  return completeLogin(
    apiKey,
    clientId,
    requestWorkOsAuthentication(apiKey, clientId, 'urn:workos:oauth:grant-type:mfa-totp', {
      code: mfaCode,
      authentication_challenge_id: pendingLogin.challengeId,
      pending_authentication_token: pendingLogin.pendingToken,
    }),
  );
};
