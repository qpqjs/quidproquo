import { askUserDirectoryDecodeAccessToken } from '@qpqjs/core';

import { describe, expect, it, vi } from 'vitest';

import { buildWorkOsAccessToken, forgedTestKeys, invokeWorkOsProcessor } from './__fixtures__';
import { getUserDirectoryDecodeAccessTokenActionProcessor } from './getUserDirectoryDecodeAccessTokenActionProcessor';

vi.mock('jwks-rsa', async () => {
  const { workOsTestKeys } = await import('./__fixtures__/workOsTestKeys');

  return { default: () => ({ getSigningKey: async () => ({ getPublicKey: () => workOsTestKeys.publicKey }) }) };
});

const invoke = (payload: unknown, options?: Parameters<typeof invokeWorkOsProcessor>[3]) =>
  invokeWorkOsProcessor(getUserDirectoryDecodeAccessTokenActionProcessor, askUserDirectoryDecodeAccessToken, payload, options);

describe('getUserDirectoryDecodeAccessTokenActionProcessor', () => {
  const payload = (accessToken: string, ignoreExpiration = false) => ({ userDirectoryName: 'users', accessToken, ignoreExpiration });

  it('answers who a good token is for', async () => {
    const [result] = await invoke(payload(buildWorkOsAccessToken({ display_name: 'someone@example.com' })));

    expect(result).toEqual({
      userId: 'user_1',
      username: 'user_1',
      displayName: 'someone@example.com',
      exp: expect.any(Number),
      userDirectory: 'users',
      wasValid: true,
    });
  });

  it('shows the user id when the token carries no display name', async () => {
    expect((await invoke(payload(buildWorkOsAccessToken())))[0].displayName).toBe('user_1');
  });

  it.each([
    ['is forged', buildWorkOsAccessToken({}, forgedTestKeys.privateKey)],
    ['is for another application in the environment', buildWorkOsAccessToken({ client_id: 'client_2' })],
    ['names no application', buildWorkOsAccessToken({ client_id: undefined })],
    ['has no session', buildWorkOsAccessToken({ sid: undefined })],
    ['has no login time', buildWorkOsAccessToken({ auth_time: undefined })],
    ['is for an agent', buildWorkOsAccessToken({ sub_profile: 'agent' })],
    ['is for a widget', buildWorkOsAccessToken({ sub_type: 'widget' })],
    ['has expired', buildWorkOsAccessToken({ exp: 1_700_000_000 })],
    ['is not a token', 'nonsense'],
    ['is empty', ''],
  ])('answers Unauthorized for a token that %s', async (_reason: string, accessToken: string) => {
    const [result, error] = await invoke(payload(accessToken));

    expect(result).toBeUndefined();
    expect(error?.errorType).toBe(askUserDirectoryDecodeAccessToken.errorType.Unauthorized);
  });

  it('accepts an expired token only when told to ignore that, and still checks who signed it', async () => {
    const expired = { exp: 1_700_000_000 };

    expect((await invoke(payload(buildWorkOsAccessToken(expired), true)))[0]?.userId).toBe('user_1');
    expect((await invoke(payload(buildWorkOsAccessToken(expired, forgedTestKeys.privateKey), true)))[1]).toBeDefined();
  });
});
