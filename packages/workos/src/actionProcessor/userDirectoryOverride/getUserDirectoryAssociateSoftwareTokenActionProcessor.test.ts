import { askUserDirectoryAssociateSoftwareToken, ErrorTypeEnum } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { openPendingLogin } from '../../logic/utils/openPendingLogin';
import { sealPendingLogin } from '../../logic/utils/sealPendingLogin';
import { getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi } from './__fixtures__';
import { getUserDirectoryAssociateSoftwareTokenActionProcessor } from './getUserDirectoryAssociateSoftwareTokenActionProcessor';

const associate = (session: string) =>
  invokeWorkOsProcessor(getUserDirectoryAssociateSoftwareTokenActionProcessor, askUserDirectoryAssociateSoftwareToken, {
    userDirectoryName: 'users',
    session,
  });

describe('getUserDirectoryAssociateSoftwareTokenActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('enrols an authenticator for the user in the session, and keeps the time they have left', async () => {
    const expiresAt = Date.now() + 60_000;
    const fetchMock = stubWorkOsApi({
      body: { authentication_factor: { totp: { secret: 'SECRET' } }, authentication_challenge: { id: 'challenge_1' } },
    });

    const [result] = await associate(sealPendingLogin('sk_test', 'client_1', { pendingToken: 'pending_1', enrolUserId: 'user_1', expiresAt }));

    expect(result.secretCode).toBe('SECRET');
    expect(openPendingLogin('sk_test', 'client_1', result.session)).toEqual({ pendingToken: 'pending_1', challengeId: 'challenge_1', expiresAt });
    expect(getWorkOsRequest(fetchMock)).toMatchObject({
      url: 'https://api.workos.com/user_management/users/user_1/auth_factors',
      body: { type: 'totp' },
    });
  });

  it('never adds an authenticator to an account that is being asked for a code', async () => {
    const fetchMock = stubWorkOsApi();
    const session = sealPendingLogin('sk_test', 'client_1', {
      pendingToken: 'pending_1',
      challengeId: 'challenge_1',
      expiresAt: Date.now() + 60_000,
    });

    expect((await associate(session))[1]?.errorType).toBe(ErrorTypeEnum.Unauthorized);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
