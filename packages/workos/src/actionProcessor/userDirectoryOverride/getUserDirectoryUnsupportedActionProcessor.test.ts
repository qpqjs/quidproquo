import { actionResult, askUserDirectoryChangePassword, askUserDirectoryForgotPassword, ErrorTypeEnum } from '@qpqjs/core';

import { describe, expect, it } from 'vitest';

import { buildWorkOsAccessToken, invokeWorkOsProcessor } from './__fixtures__';
import { getUserDirectoryUnsupportedActionProcessor } from './getUserDirectoryUnsupportedActionProcessor';

const baseActionProcessors = {
  [askUserDirectoryForgotPassword.actionType]: async () => actionResult('base'),
  [askUserDirectoryChangePassword.actionType]: async () => actionResult('base'),
};

describe('getUserDirectoryUnsupportedActionProcessor', () => {
  it('fails clearly for a WorkOS directory, however the call says which one it is', async () => {
    const [, byName] = await invokeWorkOsProcessor(
      getUserDirectoryUnsupportedActionProcessor,
      askUserDirectoryForgotPassword,
      { userDirectoryName: 'users', username: 'x' },
      { baseActionProcessors },
    );
    const [, byToken] = await invokeWorkOsProcessor(
      getUserDirectoryUnsupportedActionProcessor,
      askUserDirectoryChangePassword,
      { accessToken: buildWorkOsAccessToken() },
      { baseActionProcessors },
    );

    expect([byName?.errorType, byToken?.errorType]).toEqual([ErrorTypeEnum.NotImplemented, ErrorTypeEnum.NotImplemented]);
  });

  it('leaves other directories to the processor it replaced', async () => {
    const [result] = await invokeWorkOsProcessor(
      getUserDirectoryUnsupportedActionProcessor,
      askUserDirectoryForgotPassword,
      { userDirectoryName: 'staff', username: 'x' },
      { baseActionProcessors },
    );

    expect(result).toBe('base');
  });
});
