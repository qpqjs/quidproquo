import { askUserDirectoryConfirmForgotPassword, AuthenticateUserChallenge } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildWorkOsAccessToken, getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi } from './__fixtures__';
import { getUserDirectoryConfirmForgotPasswordActionProcessor } from './getUserDirectoryConfirmForgotPasswordActionProcessor';

const { errorType } = askUserDirectoryConfirmForgotPassword;
const owner = { user: { id: 'user_1', email: 'owner@example.org' } };

const confirm = () =>
  invokeWorkOsProcessor(getUserDirectoryConfirmForgotPasswordActionProcessor, askUserDirectoryConfirmForgotPassword, {
    userDirectoryName: 'users',
    code: 'reset_1',
    username: '',
    password: 'new-password',
  });

describe('getUserDirectoryConfirmForgotPasswordActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sets the password, then logs in whoever the link belongs to', async () => {
    const fetchMock = stubWorkOsApi({ body: owner }, { body: { access_token: buildWorkOsAccessToken(), refresh_token: 'refresh_1' } });

    const [result] = await confirm();

    expect(result.authenticationInfo.refreshToken).toBe('refresh_1');
    expect(getWorkOsRequest(fetchMock).body).toEqual({ token: 'reset_1', new_password: 'new-password' });
    expect(getWorkOsRequest(fetchMock, 1).body).toMatchObject({ grant_type: 'password', email: 'owner@example.org', password: 'new-password' });
  });

  it('still asks for the second factor', async () => {
    stubWorkOsApi(
      { body: owner },
      { status: 403, body: { code: 'mfa_enrollment', pending_authentication_token: 'pending_1', user: { id: 'user_1' } } },
    );

    expect((await confirm())[0].challenge).toBe(AuthenticateUserChallenge.MFA_SETUP);
  });

  it.each([
    [400, errorType.ExpiredCode],
    [404, errorType.ExpiredCode],
    [422, errorType.InvalidNewPassword],
    [429, errorType.LimitExceeded],
  ])('maps a %s from WorkOS to %s', async (status: number, expected: string) => {
    stubWorkOsApi({ status });

    expect((await confirm())[1]?.errorType).toBe(expected);
  });
});
