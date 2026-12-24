import { askUserDirectoryRespondToAuthChallenge, AuthenticateUserChallenge, ErrorTypeEnum } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { sealPendingLogin } from '../../logic/utils/sealPendingLogin';
import { buildWorkOsAccessToken, getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi } from './__fixtures__';
import { getUserDirectoryRespondToAuthChallengeActionProcessor } from './getUserDirectoryRespondToAuthChallengeActionProcessor';

const { errorType } = askUserDirectoryRespondToAuthChallenge;
const inOneMinute = () => Date.now() + 60_000;
const buildSession = (expiresAt = inOneMinute(), clientId = 'client_1') =>
  sealPendingLogin('sk_test', clientId, { pendingToken: 'pending_1', challengeId: 'challenge_1', expiresAt });

const respond = (session: string, challenge = AuthenticateUserChallenge.SOFTWARE_TOKEN_MFA) =>
  invokeWorkOsProcessor(getUserDirectoryRespondToAuthChallengeActionProcessor, askUserDirectoryRespondToAuthChallenge, {
    userDirectoryName: 'users',
    authChallenge: { challenge, username: 'someone@example.org', session, mfaCode: '123456' },
  });

describe('getUserDirectoryRespondToAuthChallengeActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([AuthenticateUserChallenge.SOFTWARE_TOKEN_MFA, AuthenticateUserChallenge.MFA_SETUP])(
    'finishes the login with the code (%s)',
    async (challenge: AuthenticateUserChallenge) => {
      const fetchMock = stubWorkOsApi({ body: { access_token: buildWorkOsAccessToken(), refresh_token: 'refresh_1' } });

      const [result] = await respond(buildSession(), challenge);

      expect(result.authenticationInfo.refreshToken).toBe('refresh_1');
      expect(getWorkOsRequest(fetchMock).body).toEqual({
        client_id: 'client_1',
        client_secret: 'sk_test',
        grant_type: 'urn:workos:oauth:grant-type:mfa-totp',
        code: '123456',
        authentication_challenge_id: 'challenge_1',
        pending_authentication_token: 'pending_1',
      });
    },
  );

  it.each([400, 422])('says the code is wrong when WorkOS refuses it (%s)', async (status: number) => {
    stubWorkOsApi({ status, body: { code: 'something_undocumented' } });

    expect((await respond(buildSession()))[1]?.errorType).toBe(errorType.InvalidCode);
  });

  it('refuses a session that expired, was changed, or was made for another directory, without calling WorkOS', async () => {
    const fetchMock = stubWorkOsApi();
    const session = buildSession();
    const changed = `${session.slice(0, -2)}${session.endsWith('AA') ? 'BB' : 'AA'}`;

    const errors = await Promise.all(
      [buildSession(Date.now() - 1), changed, buildSession(inOneMinute(), 'client_2'), 'junk'].map((value) => respond(value)),
    );

    expect(errors.map(([, error]) => error?.errorType)).toEqual(Array(4).fill(errorType.Unauthorized));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a session that still has to set up an authenticator', async () => {
    const session = sealPendingLogin('sk_test', 'client_1', { pendingToken: 'pending_1', enrolUserId: 'user_1', expiresAt: inOneMinute() });

    expect((await respond(session))[1]?.errorType).toBe(errorType.Unauthorized);
  });

  it('refuses other kinds of challenge', async () => {
    expect((await respond(buildSession(), AuthenticateUserChallenge.NEW_PASSWORD_REQUIRED))[1]?.errorType).toBe(ErrorTypeEnum.NotImplemented);
  });
});
