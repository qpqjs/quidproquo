import { IdentityProviderSignIn, UserDirectoryIdentityProvider } from '@qpqjs/core';

import { createHash, randomBytes } from 'node:crypto';

const workOsProviders: Record<UserDirectoryIdentityProvider, string> = {
  [UserDirectoryIdentityProvider.Apple]: 'AppleOAuth',
  [UserDirectoryIdentityProvider.Google]: 'GoogleOAuth',
};

/** Builds the address that starts a login with an identity provider. Needs no request and no API key. */
export const startIdentityProviderSignIn = (
  clientId: string,
  identityProvider: UserDirectoryIdentityProvider,
  redirectUri: string,
): IdentityProviderSignIn => {
  const state = randomBytes(32).toString('base64url');
  const codeVerifier = randomBytes(32).toString('base64url');

  const query = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    provider: workOsProviders[identityProvider],
    redirect_uri: redirectUri,
    state,
    code_challenge: createHash('sha256').update(codeVerifier).digest('base64url'),
    code_challenge_method: 'S256',
  });

  return { url: `https://api.workos.com/user_management/authorize?${query.toString()}`, state, codeVerifier };
};
