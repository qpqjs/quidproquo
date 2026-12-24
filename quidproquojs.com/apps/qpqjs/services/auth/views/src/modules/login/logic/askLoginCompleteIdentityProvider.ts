import { AskResponse, askUserDirectoryCompleteIdentityProviderSignIn, AuthenticateUserResponse, QPQError } from '@qpqjs/core';

import { askLoginFail } from '../actionCreators/askLoginFail';
import { askLoginStart } from '../actionCreators/askLoginStart';
import { askAuthRequest } from '../transport/askAuthRequest';
import { IdentityProviderReturn } from '../types/IdentityProviderReturn';
import { askLoginFinish } from './askLoginFinish';

/**
 * Finishes signing in with an identity provider. Refused unless this browser started it, so that a link someone else made cannot sign
 * the visitor in to that person's account.
 */
export function* askLoginCompleteIdentityProvider({ code, state, started, redirectUri }: IdentityProviderReturn): AskResponse<void> {
  if (!code || !started || state !== started.state) {
    return yield* askLoginFail('Signing in did not finish. Try again.');
  }

  yield* askLoginStart();

  const response = yield* askAuthRequest<AuthenticateUserResponse & Partial<QPQError>>('POST', '/identityProvider/complete', {
    body: { code, codeVerifier: started.codeVerifier, redirectUri },
  });

  if (response?.data?.errorType === askUserDirectoryCompleteIdentityProviderSignIn.errorType.Unauthorized) {
    return yield* askLoginFail('That account cannot log in here.');
  }

  yield* askLoginFinish(response, false);
}
