import { askUserDirectoryStartIdentityProviderSignIn, UserDirectoryIdentityProvider } from '@qpqjs/core';

import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { invokeWorkOsProcessor } from './__fixtures__';
import { getUserDirectoryStartIdentityProviderSignInActionProcessor } from './getUserDirectoryStartIdentityProviderSignInActionProcessor';

const start = (identityProvider = UserDirectoryIdentityProvider.Google) =>
  invokeWorkOsProcessor(getUserDirectoryStartIdentityProviderSignInActionProcessor, askUserDirectoryStartIdentityProviderSignIn, {
    userDirectoryName: 'users',
    identityProvider,
    redirectUri: 'https://site.test/back',
  });

describe('getUserDirectoryStartIdentityProviderSignInActionProcessor', () => {
  it('answers the Google address, with the hash of the verifier and never the verifier', async () => {
    const [{ url, state, codeVerifier }] = await start();
    const { origin, pathname, searchParams } = new URL(url);

    expect(`${origin}${pathname}`).toBe('https://api.workos.com/user_management/authorize');
    expect(Object.fromEntries(searchParams)).toEqual({
      response_type: 'code',
      client_id: 'client_1',
      provider: 'GoogleOAuth',
      redirect_uri: 'https://site.test/back',
      state,
      code_challenge: createHash('sha256').update(codeVerifier).digest('base64url'),
      code_challenge_method: 'S256',
    });
    expect(url).not.toContain(codeVerifier);
  });

  it('sends an Apple login to Apple', async () => {
    const [{ url }] = await start(UserDirectoryIdentityProvider.Apple);

    expect(new URL(url).searchParams.get('provider')).toBe('AppleOAuth');
  });

  it('is different every time', async () => {
    const [[first], [second]] = await Promise.all([start(), start()]);

    expect(first.state).not.toBe(second.state);
    expect(first.codeVerifier).not.toBe(second.codeVerifier);
  });
});
