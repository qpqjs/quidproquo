import { askUserDirectoryGetUserAttributes } from '@qpqjs/core';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { getWorkOsRequest, invokeWorkOsProcessor, stubWorkOsApi } from './__fixtures__';
import { getUserDirectoryGetUserAttributesActionProcessor } from './getUserDirectoryGetUserAttributesActionProcessor';

const invoke = (payload: unknown, options?: Parameters<typeof invokeWorkOsProcessor>[3]) =>
  invokeWorkOsProcessor(getUserDirectoryGetUserAttributesActionProcessor, askUserDirectoryGetUserAttributes, payload, options);

describe('getUserDirectoryGetUserAttributesActionProcessor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const user = { id: 'user_1', email: 'someone@example.com', email_verified: true, first_name: 'Some', last_name: null };
  const attributes = { userId: 'user_1', email: 'someone@example.com', emailVerified: true, givenName: 'Some' };

  it('looks a user up by id', async () => {
    const fetchMock = stubWorkOsApi({ body: user });

    expect((await invoke({ userDirectoryName: 'users', username: 'user_1' }))[0]).toEqual(attributes);
    expect(getWorkOsRequest(fetchMock).url).toBe('https://api.workos.com/user_management/users/user_1');
  });

  it('looks a user up by email', async () => {
    const fetchMock = stubWorkOsApi({ body: { data: [user] } });

    expect((await invoke({ userDirectoryName: 'users', username: 'some+one@example.com' }))[0]).toEqual(attributes);
    expect(getWorkOsRequest(fetchMock).url).toBe('https://api.workos.com/user_management/users?email=some%2Bone%40example.com');
  });

  it('answers UserNotFound when there is no such user', async () => {
    stubWorkOsApi({ status: 404 }, { body: { data: [] } });

    expect((await invoke({ userDirectoryName: 'users', username: 'nobody' }))[1]?.errorType).toBe(
      askUserDirectoryGetUserAttributes.errorType.UserNotFound,
    );
    expect((await invoke({ userDirectoryName: 'users', username: 'no@body' }))[1]?.errorType).toBe(
      askUserDirectoryGetUserAttributes.errorType.UserNotFound,
    );
  });
});
