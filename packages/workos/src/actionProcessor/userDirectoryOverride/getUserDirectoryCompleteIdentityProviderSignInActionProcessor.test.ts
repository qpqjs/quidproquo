import { askUserDirectoryCompleteIdentityProviderSignIn, AuthenticateUserChallenge } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildWorkOsAccessToken, getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi } from './__fixtures__';
import { getUserDirectoryCompleteIdentityProviderSignInActionProcessor } from './getUserDirectoryCompleteIdentityProviderSignInActionProcessor';

const complete = () =>
  invokeWorkOsProcessor(getUserDirectoryCompleteIdentityProviderSignInActionProcessor, askUserDirectoryCompleteIdentityProviderSignIn, {
    userDirectoryName: 'users',
    code: 'code_1',
    codeVerifier: 'verifier_1',
    redirectUri: 'https://site.test/back',
  });

describe('getUserDirectoryCompleteIdentityProviderSignInActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('swaps the code and verifier for tokens', async () => {
    const fetchMock = stubWorkOsApi({ body: { access_token: buildWorkOsAccessToken(), refresh_token: 'refresh_1' } });

    expect((await complete())[0].authenticationInfo.refreshToken).toBe('refresh_1');
    expect(getWorkOsRequest(fetchMock).body).toMatchObject({ grant_type: 'authorization_code', code: 'code_1', code_verifier: 'verifier_1' });
  });

  it('still asks for the second factor', async () => {
    stubWorkOsApi({ status: 403, body: { code: 'mfa_enrollment', pending_authentication_token: 'pending_1', user: { id: 'user_1' } } });

    expect((await complete())[0].challenge).toBe(AuthenticateUserChallenge.MFA_SETUP);
  });

  it.each([400, 403, 404, 422])('refuses the login when WorkOS does (%s)', async (status: number) => {
    stubWorkOsApi({ status });

    expect((await complete())[1]?.errorType).toBe(askUserDirectoryCompleteIdentityProviderSignIn.errorType.Unauthorized);
  });
});
