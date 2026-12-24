import { AuthenticateUserResponse } from '@qpqjs/core';

import { completeLogin } from './utils/completeLogin';
import { requestWorkOsAuthentication } from './utils/requestWorkOsAuthentication';

/** Swaps the code from an identity provider login for tokens, or the second factor the user still has to pass. */
export const completeIdentityProviderSignIn = (
  apiKey: string,
  clientId: string,
  code: string,
  codeVerifier: string,
): Promise<AuthenticateUserResponse> =>
  completeLogin(apiKey, clientId, requestWorkOsAuthentication(apiKey, clientId, 'authorization_code', { code, code_verifier: codeVerifier }));
