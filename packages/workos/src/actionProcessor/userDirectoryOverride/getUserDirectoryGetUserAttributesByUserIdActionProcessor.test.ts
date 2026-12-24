import { askUserDirectoryGetUserAttributesByUserId } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi } from './__fixtures__';
import { getUserDirectoryGetUserAttributesByUserIdActionProcessor } from './getUserDirectoryGetUserAttributesByUserIdActionProcessor';

const invoke = (payload: unknown, options?: Parameters<typeof invokeWorkOsProcessor>[3]) =>
  invokeWorkOsProcessor(getUserDirectoryGetUserAttributesByUserIdActionProcessor, askUserDirectoryGetUserAttributesByUserId, payload, options);

describe('getUserDirectoryGetUserAttributesByUserIdActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('answers the user, with the id kept inside its part of the path', async () => {
    const fetchMock = stubWorkOsApi({
      body: { id: 'user_1', email: 'someone@example.com', email_verified: true, first_name: 'Some', last_name: null },
    });

    expect((await invoke({ userDirectoryName: 'users', userId: 'user_1/../x' }))[0]).toMatchObject({ email: 'someone@example.com' });
    expect(getWorkOsRequest(fetchMock).url).toBe('https://api.workos.com/user_management/users/user_1%2F..%2Fx');
  });

  it('answers UserNotFound when there is no such user', async () => {
    stubWorkOsApi({ status: 404 });

    expect((await invoke({ userDirectoryName: 'users', userId: 'nobody' }))[1]?.errorType).toBe(
      askUserDirectoryGetUserAttributesByUserId.errorType.UserNotFound,
    );
  });
});
