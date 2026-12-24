import { askUserDirectorySetAccessToken, ErrorTypeEnum } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildWorkOsAccessToken, forgedTestKeys, invokeWorkOsProcessor } from './__fixtures__';
import { getUserDirectorySetAccessTokenActionProcessor } from './getUserDirectorySetAccessTokenActionProcessor';

vi.mock('jwks-rsa', async () => {
  const { workOsTestKeys } = await import('./__fixtures__/workOsTestKeys');

  return { default: () => ({ getSigningKey: async () => ({ getPublicKey: () => workOsTestKeys.publicKey }) }) };
});

const invoke = (payload: unknown, options?: Parameters<typeof invokeWorkOsProcessor>[3]) =>
  invokeWorkOsProcessor(getUserDirectorySetAccessTokenActionProcessor, askUserDirectorySetAccessToken, payload, options);

describe('getUserDirectorySetAccessTokenActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('puts a good token on the session', async () => {
    const accessToken = buildWorkOsAccessToken();
    const updateSession = vi.fn();

    const [result] = await invoke({ userDirectoryName: 'users', accessToken }, { updateSession });

    expect(result.userId).toBe('user_1');
    expect(updateSession).toHaveBeenCalledWith({ decodedAccessToken: result, accessToken });
  });

  it('leaves the session alone for a bad one', async () => {
    const updateSession = vi.fn();

    const [, error] = await invoke(
      { userDirectoryName: 'users', accessToken: buildWorkOsAccessToken({}, forgedTestKeys.privateKey) },
      { updateSession },
    );

    expect(error?.errorType).toBe(ErrorTypeEnum.Unauthorized);
    expect(updateSession).not.toHaveBeenCalled();
  });
});
