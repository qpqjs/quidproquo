import { actionResult, askUserDirectoryConfirmEmailVerification, askUserDirectoryGetUsers, ErrorTypeEnum } from '@qpqjs/core';

import { describe, expect, it } from 'vitest';

import { buildWorkOsAccessToken, invokeWorkOsProcessor } from './__fixtures__';
import { getUserDirectoryUnsupportedActionProcessor } from './getUserDirectoryUnsupportedActionProcessor';

const baseActionProcessors = {
  [askUserDirectoryGetUsers.actionType]: async () => actionResult('base'),
  [askUserDirectoryConfirmEmailVerification.actionType]: async () => actionResult('base'),
};

describe('getUserDirectoryUnsupportedActionProcessor', () => {
  it('fails clearly for a WorkOS directory, however the call says which one it is', async () => {
    const [, byName] = await invokeWorkOsProcessor(
      getUserDirectoryUnsupportedActionProcessor,
      askUserDirectoryGetUsers,
      { userDirectoryName: 'users' },
      { baseActionProcessors },
    );
    const [, byToken] = await invokeWorkOsProcessor(
      getUserDirectoryUnsupportedActionProcessor,
      askUserDirectoryConfirmEmailVerification,
      { accessToken: buildWorkOsAccessToken() },
      { baseActionProcessors },
    );

    expect([byName?.errorType, byToken?.errorType]).toEqual([ErrorTypeEnum.NotImplemented, ErrorTypeEnum.NotImplemented]);
  });

  it('leaves other directories to the processor it replaced', async () => {
    const [result] = await invokeWorkOsProcessor(
      getUserDirectoryUnsupportedActionProcessor,
      askUserDirectoryGetUsers,
      { userDirectoryName: 'staff' },
      { baseActionProcessors },
    );

    expect(result).toBe('base');
  });
});
