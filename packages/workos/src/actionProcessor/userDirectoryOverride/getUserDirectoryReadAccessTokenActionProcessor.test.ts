import { askUserDirectoryReadAccessToken, ErrorTypeEnum } from '@qpqjs/core';

import { describe, expect, it, vi } from 'vitest';

import { buildWorkOsAccessToken, invokeWorkOsProcessor } from './__fixtures__';
import { getUserDirectoryReadAccessTokenActionProcessor } from './getUserDirectoryReadAccessTokenActionProcessor';

vi.mock('jwks-rsa', async () => {
  const { workOsTestKeys } = await import('./__fixtures__/workOsTestKeys');

  return { default: () => ({ getSigningKey: async () => ({ getPublicKey: () => workOsTestKeys.publicKey }) }) };
});

const invoke = (payload: unknown, options?: Parameters<typeof invokeWorkOsProcessor>[3]) =>
  invokeWorkOsProcessor(getUserDirectoryReadAccessTokenActionProcessor, askUserDirectoryReadAccessToken, payload, options);

describe('getUserDirectoryReadAccessTokenActionProcessor', () => {
  const read = { userDirectoryName: 'users', ignoreExpiration: false };
  const future = Math.floor(Date.now() / 1000) + 300;
  const past = 1_700_000_000;

  it('answers the verified token already on the session', async () => {
    const decodedAccessToken = { userId: 'user_1', exp: future, wasValid: true };

    expect((await invoke(read, { session: { decodedAccessToken } }))[0]).toBe(decodedAccessToken);
  });

  it.each([future, 0])('refuses one on the session that was never checked (exp %s)', async (exp: number) => {
    const session = { decodedAccessToken: { userId: 'user_1', exp, wasValid: false } };

    expect((await invoke({ ...read, ignoreExpiration: true }, { session }))[1]?.errorType).toBe(ErrorTypeEnum.Unauthorized);
  });

  it('refuses an expired one on the session unless told to ignore that', async () => {
    const session = { decodedAccessToken: { userId: 'user_1', exp: past, wasValid: false } };

    expect((await invoke(read, { session }))[1]?.errorType).toBe(ErrorTypeEnum.Invalid);
    expect((await invoke({ ...read, ignoreExpiration: true }, { session }))[0]?.userId).toBe('user_1');
  });

  it('checks the raw token when nothing is decoded yet', async () => {
    expect((await invoke(read, { session: { accessToken: buildWorkOsAccessToken() } }))[0]?.userId).toBe('user_1');
    expect((await invoke(read, { session: {} }))[1]?.errorType).toBe(ErrorTypeEnum.Unauthorized);
  });
});
