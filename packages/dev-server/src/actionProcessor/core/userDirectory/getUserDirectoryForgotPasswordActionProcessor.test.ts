import { defineUserDirectory, ErrorTypeEnum, UserDirectoryActionType } from '@qpqjs/core';
import { buildTestQpqConfig, invokeProcessor, noopDynamicModuleLoader } from '@qpqjs/testing';
import { UserDirectoryEmailKind } from '@qpqjs/webserver';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DEV_USER_EMAIL } from '../../../logic/auth/devAuth';
import { sendDevUserDirectoryEmail } from '../../../logic/auth/sendDevUserDirectoryEmail';
import { getUserDirectoryForgotPasswordActionProcessor } from './getUserDirectoryForgotPasswordActionProcessor';

vi.mock('../../../logic/auth/sendDevUserDirectoryEmail', () => ({ sendDevUserDirectoryEmail: vi.fn() }));

const getProcessor = async () => {
  const processors = await getUserDirectoryForgotPasswordActionProcessor(
    buildTestQpqConfig([defineUserDirectory('directory', { legacyPreferredUsernameEmail: false })]),
    noopDynamicModuleLoader,
  );
  return processors[UserDirectoryActionType.ForgotPassword];
};

describe('getUserDirectoryForgotPasswordActionProcessor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(sendDevUserDirectoryEmail).mockResolvedValue(null);
  });

  it('answers an email delivery to the given login', async () => {
    const process = await getProcessor();

    const [result, error] = await invokeProcessor(process!, { userDirectoryName: 'directory', username: 'joe@example.com' });

    expect(error).toBeUndefined();
    expect(result).toEqual({ attributeName: 'email', deliveryMedium: 'EMAIL', destination: 'joe@example.com' });
  });

  it('asks the directory to email a reset password code to that login', async () => {
    const process = await getProcessor();

    await invokeProcessor(process!, { userDirectoryName: 'directory', username: 'joe@example.com' });

    expect(sendDevUserDirectoryEmail).toHaveBeenCalledWith(
      { serviceName: 'test-module', directoryName: 'directory' },
      UserDirectoryEmailKind.ResetPassword,
      'joe@example.com',
    );
  });

  it('fails the request when the send failed', async () => {
    vi.mocked(sendDevUserDirectoryEmail).mockResolvedValue({ errorType: ErrorTypeEnum.GenericError, errorText: 'mail is down' });
    const process = await getProcessor();

    const [result, error] = await invokeProcessor(process!, { userDirectoryName: 'directory', username: 'joe@example.com' });

    expect(result).toBeUndefined();
    expect(error).toMatchObject({ errorType: ErrorTypeEnum.GenericError, errorText: 'mail is down' });
  });

  it('falls back to the dev user when no login is given', async () => {
    const process = await getProcessor();

    const [result] = await invokeProcessor(process!, { userDirectoryName: 'directory', username: '' });

    expect(result).toEqual({ attributeName: 'email', deliveryMedium: 'EMAIL', destination: DEV_USER_EMAIL });
  });

  it('fails for a directory that is not defined', async () => {
    const process = await getProcessor();

    const [result, error] = await invokeProcessor(process!, { userDirectoryName: 'nowhere', username: 'joe@example.com' });

    expect(result).toBeUndefined();
    expect(error).toBeDefined();
  });
});
