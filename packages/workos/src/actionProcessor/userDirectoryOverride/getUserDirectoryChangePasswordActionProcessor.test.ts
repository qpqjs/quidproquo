import { askUserDirectoryChangePassword } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildWorkOsAccessToken, forgedTestKeys, getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi, workOsTestKeys } from './__fixtures__';
import { getUserDirectoryChangePasswordActionProcessor } from './getUserDirectoryChangePasswordActionProcessor';

vi.mock('../../logic/utils/getWorkOsJwksClient', () => ({
  getWorkOsJwksClient: () => ({ getSigningKey: async () => ({ getPublicKey: () => workOsTestKeys.publicKey }) }),
}));

const { errorType } = askUserDirectoryChangePassword;
const user = { body: { id: 'user_1', email: 'someone@example.org' } };
const loggedIn = () => ({ body: { access_token: buildWorkOsAccessToken({ sid: 'session_check' }), refresh_token: 'refresh_1' } });

const change = (accessToken = buildWorkOsAccessToken()) =>
  invokeWorkOsProcessor(getUserDirectoryChangePasswordActionProcessor, askUserDirectoryChangePassword, {
    oldPassword: 'old',
    newPassword: 'new',
    accessToken,
  });

describe('getUserDirectoryChangePasswordActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('checks the old password, sets the new one, and ends every session but this one', async () => {
    const sessions = { body: { data: [{ id: 'session_1' }, { id: 'session_2' }] } };
    const fetchMock = stubWorkOsApi(user, loggedIn(), {}, user, sessions, {});

    const [, error] = await change();

    expect(error).toBeUndefined();
    expect(getWorkOsRequest(fetchMock, 1).body).toMatchObject({ grant_type: 'password', email: 'someone@example.org', password: 'old' });
    expect(getWorkOsRequest(fetchMock, 2).body).toEqual({ session_id: 'session_check' });
    expect(getWorkOsRequest(fetchMock, 3)).toMatchObject({ method: 'PUT', body: { password: 'new' } });
    expect(getWorkOsRequest(fetchMock, 5).body).toEqual({ session_id: 'session_2' });
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it('takes being asked for a second factor as the right password', async () => {
    const fetchMock = stubWorkOsApi(user, { status: 403, body: { code: 'mfa_challenge' } }, user, { body: { data: [] } });

    expect((await change())[1]).toBeUndefined();
    expect(getWorkOsRequest(fetchMock, 2).method).toBe('PUT');
  });

  it('changes nothing when the old password is wrong', async () => {
    const fetchMock = stubWorkOsApi(user, { status: 400, body: { code: 'invalid_credentials' } });

    expect((await change())[1]?.errorType).toBe(errorType.IncorrectPassword);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('refuses a forged access token without calling WorkOS', async () => {
    const fetchMock = stubWorkOsApi();

    expect((await change(buildWorkOsAccessToken({}, forgedTestKeys.privateKey)))[1]?.errorType).toBe(errorType.IncorrectPassword);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
