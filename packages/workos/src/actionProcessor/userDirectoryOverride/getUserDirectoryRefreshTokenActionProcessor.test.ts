import { askUserDirectoryRefreshToken } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildWorkOsAccessToken, getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi } from './__fixtures__';
import { getUserDirectoryRefreshTokenActionProcessor } from './getUserDirectoryRefreshTokenActionProcessor';

const invoke = (payload: unknown, options?: Parameters<typeof invokeWorkOsProcessor>[3]) =>
  invokeWorkOsProcessor(getUserDirectoryRefreshTokenActionProcessor, askUserDirectoryRefreshToken, payload, options);

describe('getUserDirectoryRefreshTokenActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const payload = { userDirectoryName: 'users', refreshToken: 'refresh_1' };

  it('swaps the refresh token for new tokens', async () => {
    const accessToken = buildWorkOsAccessToken();
    const fetchMock = stubWorkOsApi({ body: { access_token: accessToken, refresh_token: 'refresh_2' } });

    const [result] = await invoke(payload);

    expect(result.authenticationInfo).toMatchObject({ accessToken, refreshToken: 'refresh_2' });
    expect(getWorkOsRequest(fetchMock).body).toMatchObject({ grant_type: 'refresh_token', refresh_token: 'refresh_1' });
  });

  it('answers Unauthorized for a refresh token that no longer works', async () => {
    stubWorkOsApi({ status: 400, body: { error: 'invalid_grant' } });

    expect((await invoke(payload))[1]?.errorType).toBe(askUserDirectoryRefreshToken.errorType.Unauthorized);
  });

  it('answers LimitExceeded when throttled, so the caller does not sign the user out', async () => {
    stubWorkOsApi({ status: 429 });

    expect((await invoke(payload))[1]?.errorType).toBe(askUserDirectoryRefreshToken.errorType.LimitExceeded);
  });
});
