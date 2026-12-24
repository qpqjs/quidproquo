import { AskResponse, askUserDirectoryCompleteIdentityProviderSignIn, AuthenticateUserResponse } from '@qpqjs/core';

import { askAuthGetUserDirectoryName } from './askAuthGetUserDirectoryName';

/** Finishes a login with an identity provider, once the browser is back with a code. */
export function* askAuthCompleteIdentityProviderSignIn(
  code: string,
  codeVerifier: string,
  redirectUri: string,
): AskResponse<AuthenticateUserResponse> {
  const userDirectoryName = yield* askAuthGetUserDirectoryName();

  return yield* askUserDirectoryCompleteIdentityProviderSignIn(userDirectoryName, code, codeVerifier, redirectUri);
}
