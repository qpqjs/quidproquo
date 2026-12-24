import { AuthenticateUserChallenge, AuthenticateUserResponse } from '@qpqjs/core';

import { WorkOsAuthentication } from '../types';
import { createWorkOsChallenge } from './createWorkOsChallenge';
import { sealPendingLogin } from './sealPendingLogin';
import { toAuthenticateUserResponse } from './toAuthenticateUserResponse';
import { WorkOsApiError } from './WorkOsApiError';

/** How long someone has to get their code in after their password. */
const PENDING_LOGIN_LIFETIME_MS = 10 * 60 * 1000;

/**
 * Turns WorkOS's answer to a login into ours. WorkOS refuses a login that needs a second factor with an error, which
 * becomes a challenge here. Any other refusal is thrown on.
 */
export const completeLogin = async (
  apiKey: string,
  clientId: string,
  authentication: Promise<WorkOsAuthentication>,
): Promise<AuthenticateUserResponse> => {
  try {
    return toAuthenticateUserResponse(await authentication);
  } catch (error: unknown) {
    if (!(error instanceof WorkOsApiError)) {
      throw error;
    }

    const { pending_authentication_token: pendingToken, user, authentication_factors: factors } = error.getBody();
    // An identity provider login never typed its email in, and the authenticator app shows it.
    const challengeParameters: Record<string, string> = user?.email ? { email: user.email } : {};
    const expiresAt = Date.now() + PENDING_LOGIN_LIFETIME_MS;

    if (error.code === 'mfa_enrollment' && pendingToken && user) {
      return {
        challenge: AuthenticateUserChallenge.MFA_SETUP,
        challengeParameters,
        session: sealPendingLogin(apiKey, clientId, { pendingToken, expiresAt, enrolUserId: user.id }),
      };
    }

    const factor = factors?.find(({ type }) => type === undefined || type === 'totp');

    if (error.code === 'mfa_challenge' && pendingToken && factor) {
      // Started once here, not once per code, so that WorkOS counts every guess against the same challenge.
      const challengeId = await createWorkOsChallenge(apiKey, factor.id);

      return {
        challenge: AuthenticateUserChallenge.SOFTWARE_TOKEN_MFA,
        challengeParameters,
        session: sealPendingLogin(apiKey, clientId, { pendingToken, expiresAt, challengeId }),
      };
    }

    throw error;
  }
};
