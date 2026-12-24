import { AskResponse, IdentityProviderSignIn, Nullable, UserDirectoryIdentityProvider } from '@qpqjs/core';

import { askLoginFail } from '../actionCreators/askLoginFail';
import { askLoginStart } from '../actionCreators/askLoginStart';
import { askAuthRequest } from '../transport/askAuthRequest';
import { getSignInErrorMessage } from './getSignInErrorMessage';
import { isSuccessfulResponse } from './isSuccessfulResponse';

/** Asks where to send the browser to sign in with an identity provider. Answers null, and shows why, when that is not possible. */
export function* askLoginStartIdentityProvider(
  identityProvider: UserDirectoryIdentityProvider,
  redirectUri: string,
): AskResponse<Nullable<IdentityProviderSignIn>> {
  yield* askLoginStart();

  const response = yield* askAuthRequest<IdentityProviderSignIn>('POST', '/identityProvider/start', {
    body: { identityProvider, redirectUri },
  });

  if (!isSuccessfulResponse(response)) {
    yield* askLoginFail(getSignInErrorMessage());

    return null;
  }

  return response.data;
}
