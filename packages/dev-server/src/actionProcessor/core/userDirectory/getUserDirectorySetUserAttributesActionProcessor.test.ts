import { defineUserDirectory, resolveActionResult, UserDirectoryActionType } from '@qpqjs/core';
import { buildTestQpqConfig, invokeProcessor, noopDynamicModuleLoader } from '@qpqjs/testing';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildTestDevServerConfig } from '../../../__fixtures__/buildTestDevServerConfig';
import { getUserDirectorySetUserAttributesActionProcessor } from './getUserDirectorySetUserAttributesActionProcessor';

const { userStore } = vi.hoisted(() => ({
  userStore: { upsertDevUser: vi.fn() },
}));

vi.mock('../../../logic/auth/jsonUserStore', () => userStore);

const devServerConfig = buildTestDevServerConfig();
const resolvedDirectory = { serviceName: 'test-module', directoryName: 'directory' };

const getProcessor = async () => {
  const processors = await getUserDirectorySetUserAttributesActionProcessor(devServerConfig)(
    buildTestQpqConfig([defineUserDirectory('directory', { legacyPreferredUsernameEmail: false })]),
    noopDynamicModuleLoader,
  );
  return processors[UserDirectoryActionType.SetUserAttributes];
};

describe('getUserDirectorySetUserAttributesActionProcessor', () => {
  beforeEach(() => vi.clearAllMocks());

  it('persists the attributes into the store', async () => {
    userStore.upsertDevUser.mockResolvedValue({});
    const process = await getProcessor();

    const result = await invokeProcessor(process!, {
      userDirectoryName: 'directory',
      username: 'joe@example.com',
      userAttributes: { givenName: 'Joe' },
    });

    expect(userStore.upsertDevUser).toHaveBeenCalledWith('/tmp/runtime', resolvedDirectory, 'joe@example.com', { givenName: 'Joe' });
    expect(resolveActionResult(result)).toBeUndefined();
  });
});
