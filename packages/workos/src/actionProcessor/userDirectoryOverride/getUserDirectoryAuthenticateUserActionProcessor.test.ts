import {
  actionResult,
  actionResultError,
  askConfigGetSecret,
  askUserDirectoryAuthenticateUserBase,
  AuthenticateUserChallenge,
  ErrorTypeEnum,
} from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildWorkOsAccessToken, getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi } from './__fixtures__';
import { getUserDirectoryAuthenticateUserActionProcessor } from './getUserDirectoryAuthenticateUserActionProcessor';

const invoke = (payload: unknown, options?: Parameters<typeof invokeWorkOsProcessor>[3]) =>
  invokeWorkOsProcessor(getUserDirectoryAuthenticateUserActionProcessor, askUserDirectoryAuthenticateUserBase, payload, options);

describe('getUserDirectoryAuthenticateUserActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const login = { userDirectoryName: 'users', authenticateUserRequest: { isCustom: false, email: 'someone@example.com', password: 'hunter2' } };

  it('signs in with the password grant and answers the tokens', async () => {
    const accessToken = buildWorkOsAccessToken({ iat: 1_800_000_000, exp: 1_800_000_300 });
    const fetchMock = stubWorkOsApi({ body: { access_token: accessToken, refresh_token: 'refresh_1' } });

    const [result, error] = await invoke(login);

    expect(error).toBeUndefined();
    expect(result).toEqual({
      challenge: AuthenticateUserChallenge.NONE,
      authenticationInfo: {
        accessToken,
        refreshToken: 'refresh_1',
        tokenType: 'Bearer',
        expiresAt: '2027-01-15T08:05:00.000Z',
        expirationDurationInSeconds: 300,
      },
    });
    expect(getWorkOsRequest(fetchMock)).toMatchObject({
      method: 'POST',
      url: 'https://api.workos.com/user_management/authenticate',
      body: { client_id: 'client_1', client_secret: 'sk_test', grant_type: 'password', email: 'someone@example.com', password: 'hunter2' },
    });
  });

  it('answers the same error for a wrong password and an unknown user', async () => {
    stubWorkOsApi({ status: 400, body: { code: 'invalid_credentials' } }, { status: 404, body: { code: 'entity_not_found' } });

    const [, wrongPassword] = await invoke(login);
    const [, unknownUser] = await invoke(login);

    expect(wrongPassword?.errorType).toBe(askUserDirectoryAuthenticateUserBase.errorType.UserNotFound);
    expect(unknownUser).toEqual(wrongPassword);
  });

  it.each(['email_verification_required', 'organization_selection_required'])(
    'says so when the account needs a step that is not supported (%s)',
    async (code: string) => {
      stubWorkOsApi({ status: 403, body: { code, pending_authentication_token: 'pending' } });

      const [result, error] = await invoke(login);

      expect(result).toBeUndefined();
      expect(error?.errorType).toBe(ErrorTypeEnum.NotImplemented);
    },
  );

  it('starts a challenge when WorkOS wants an authenticator code, without showing the browser what WorkOS sent', async () => {
    const fetchMock = stubWorkOsApi(
      {
        status: 403,
        body: {
          code: 'mfa_challenge',
          pending_authentication_token: 'pending_1',
          user: { id: 'user_1', email: 'someone@example.com' },
          authentication_factors: [{ id: 'factor_1', type: 'totp' }],
        },
      },
      { body: { id: 'challenge_1', code: '123456' } },
    );

    const [result] = await invoke(login);

    expect(result).toEqual({
      challenge: AuthenticateUserChallenge.SOFTWARE_TOKEN_MFA,
      challengeParameters: { email: 'someone@example.com' },
      session: expect.any(String),
    });
    expect(Buffer.from(result.session, 'base64url').toString('latin1')).not.toMatch(/pending_1|challenge_1|user_1/);
    expect(getWorkOsRequest(fetchMock, 1).url).toBe('https://api.workos.com/auth/factors/factor_1/challenge');
  });

  it('asks for an authenticator to be set up when the account has to have one', async () => {
    stubWorkOsApi({ status: 403, body: { code: 'mfa_enrollment', pending_authentication_token: 'pending_1', user: { id: 'user_1' } } });

    expect((await invoke(login))[0]).toEqual({
      challenge: AuthenticateUserChallenge.MFA_SETUP,
      challengeParameters: {},
      session: expect.any(String),
    });
  });

  it('reads a code sent as an OAuth error', async () => {
    stubWorkOsApi({ status: 400, body: { error: 'sso_required' } });

    expect((await invoke(login))[1]?.errorType).toBe(ErrorTypeEnum.NotImplemented);
  });

  it.each([429, 503])('answers a retryable error when WorkOS is busy (%s)', async (status: number) => {
    stubWorkOsApi({ status });

    expect((await invoke(login))[1]?.errorType).toBe(ErrorTypeEnum.OutOfResources);
  });

  it('never puts the password, the key or the message from WorkOS in an error', async () => {
    stubWorkOsApi({ status: 401, body: { message: 'bad key sk_test for hunter2' } });

    const [, error] = await invoke(login);

    expect(error?.errorType).toBe(ErrorTypeEnum.GenericError);
    expect(JSON.stringify(error)).not.toMatch(/sk_test|hunter2/);
  });

  it('fails without calling WorkOS when the API key cannot be read', async () => {
    const fetchMock = stubWorkOsApi();

    const [, error] = await invoke(login, {
      actionProcessors: { [askConfigGetSecret.actionType]: async () => actionResultError(ErrorTypeEnum.Forbidden, 'no') },
    });

    expect(error?.errorType).toBe(ErrorTypeEnum.GenericError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('leaves a directory that is not on WorkOS to the processor it replaced', async () => {
    const fetchMock = stubWorkOsApi();

    const [result] = await invoke(
      { ...login, userDirectoryName: 'staff' },
      {
        baseActionProcessors: {
          [askUserDirectoryAuthenticateUserBase.actionType]: async (payload) => actionResult(`base:${payload.userDirectoryName}`),
        },
      },
    );

    expect(result).toBe('base:staff');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a directory that is not on WorkOS when nothing was replaced', async () => {
    expect((await invoke({ ...login, userDirectoryName: 'staff' }))[1]?.errorType).toBe(ErrorTypeEnum.NotImplemented);
  });
});
