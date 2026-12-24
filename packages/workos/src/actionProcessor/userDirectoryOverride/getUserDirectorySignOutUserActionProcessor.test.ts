import { actionResult, askUserDirectorySignOutUser } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildWorkOsAccessToken, forgedTestKeys, getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi } from './__fixtures__';
import { getUserDirectorySignOutUserActionProcessor } from './getUserDirectorySignOutUserActionProcessor';

vi.mock('jwks-rsa', async () => {
  const { workOsTestKeys } = await import('./__fixtures__/workOsTestKeys');

  return { default: () => ({ getSigningKey: async () => ({ getPublicKey: () => workOsTestKeys.publicKey }) }) };
});

const invoke = (payload: unknown, options?: Parameters<typeof invokeWorkOsProcessor>[3]) =>
  invokeWorkOsProcessor(getUserDirectorySignOutUserActionProcessor, askUserDirectorySignOutUser, payload, options);

describe('getUserDirectorySignOutUserActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ends every open session the user has, across pages', async () => {
    const fetchMock = stubWorkOsApi(
      {
        body: {
          data: [
            { id: 'session_1', status: 'active' },
            { id: 'session_2', status: 'expired' },
          ],
          list_metadata: { after: 'session_2' },
        },
      },
      { body: { data: [{ id: 'session_3', status: 'active' }], list_metadata: { after: null } } },
      {},
      {},
    );

    const [, error] = await invoke({ accessToken: buildWorkOsAccessToken() });

    expect(error).toBeUndefined();
    expect(getWorkOsRequest(fetchMock, 0).url).toBe('https://api.workos.com/user_management/users/user_1/sessions?limit=100');
    expect(getWorkOsRequest(fetchMock, 1).url).toContain('after=session_2');
    expect([2, 3].map((index) => getWorkOsRequest(fetchMock, index).body)).toEqual([{ session_id: 'session_1' }, { session_id: 'session_3' }]);
  });

  it('refuses a forged token without calling WorkOS', async () => {
    const fetchMock = stubWorkOsApi();

    const [, error] = await invoke({ accessToken: buildWorkOsAccessToken({}, forgedTestKeys.privateKey) });

    expect(error?.errorType).toBe(askUserDirectorySignOutUser.errorType.Unauthorized);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('leaves a token from another provider to the processor it replaced', async () => {
    const [result] = await invoke(
      { accessToken: buildWorkOsAccessToken({ client_id: 'someone_else' }) },
      { baseActionProcessors: { [askUserDirectorySignOutUser.actionType]: async () => actionResult('base') } },
    );

    expect(result).toBe('base');
  });
});
