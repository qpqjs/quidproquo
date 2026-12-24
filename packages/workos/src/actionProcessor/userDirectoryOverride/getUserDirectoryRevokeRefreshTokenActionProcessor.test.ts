import { askUserDirectoryRevokeRefreshToken } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildWorkOsAccessToken, getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi } from './__fixtures__';
import { getUserDirectoryRevokeRefreshTokenActionProcessor } from './getUserDirectoryRevokeRefreshTokenActionProcessor';

const invoke = (payload: unknown, options?: Parameters<typeof invokeWorkOsProcessor>[3]) =>
  invokeWorkOsProcessor(getUserDirectoryRevokeRefreshTokenActionProcessor, askUserDirectoryRevokeRefreshToken, payload, options);

describe('getUserDirectoryRevokeRefreshTokenActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const payload = { userDirectoryName: 'users', refreshToken: 'refresh_1' };

  it('ends only the session the refresh token belongs to', async () => {
    const fetchMock = stubWorkOsApi({ body: { access_token: buildWorkOsAccessToken({ sid: 'session_9' }), refresh_token: 'refresh_2' } }, {});

    const [, error] = await invoke(payload);

    expect(error).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getWorkOsRequest(fetchMock, 1)).toMatchObject({
      method: 'POST',
      url: 'https://api.workos.com/user_management/sessions/revoke',
      body: { session_id: 'session_9' },
    });
  });

  it('answers Unauthorized when the refresh token was already revoked', async () => {
    stubWorkOsApi({ status: 400, body: { error: 'invalid_grant' } });

    expect((await invoke(payload))[1]?.errorType).toBe(askUserDirectoryRevokeRefreshToken.errorType.Unauthorized);
  });
});
