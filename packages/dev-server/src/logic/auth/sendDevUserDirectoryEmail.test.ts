import { ErrorTypeEnum } from '@qpqjs/core';
import { UserDirectoryEmailKind } from '@qpqjs/webserver';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { USER_DIRECTORY_EMAIL_BUS_EVENT } from '../../actionProcessor/core/event/userDirectoryEmail/USER_DIRECTORY_EMAIL_BUS_EVENT';
import { eventBus } from '../eventBus';
import { sendDevUserDirectoryEmail } from './sendDevUserDirectoryEmail';

vi.mock('../eventBus', () => ({
  eventBus: { listenerCount: vi.fn(), publishAndWaitForResponse: vi.fn() },
}));

const userDirectory = { serviceName: 'auth', directoryName: 'directory' };

describe('sendDevUserDirectoryEmail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(eventBus.listenerCount).mockReturnValue(1);
  });

  it('asks the owning directory to email a six digit code', async () => {
    vi.mocked(eventBus.publishAndWaitForResponse).mockResolvedValue({ result: undefined });

    const error = await sendDevUserDirectoryEmail(userDirectory, UserDirectoryEmailKind.ResetPassword, 'person@example.com');

    expect(error).toBeNull();
    expect(eventBus.publishAndWaitForResponse).toHaveBeenCalledWith(USER_DIRECTORY_EMAIL_BUS_EVENT, {
      serviceName: 'auth',
      directoryName: 'directory',
      record: {
        kind: UserDirectoryEmailKind.ResetPassword,
        code: expect.stringMatching(/^\d{6}$/),
        email: 'person@example.com',
        username: 'person@example.com',
        userAttributes: { email: 'person@example.com' },
      },
    });
  });

  it('resolves to the error of a send that failed', async () => {
    const sendError = { errorType: ErrorTypeEnum.GenericError, errorText: 'mail is down' };
    vi.mocked(eventBus.publishAndWaitForResponse).mockResolvedValue({ error: sendError });

    expect(await sendDevUserDirectoryEmail(userDirectory, UserDirectoryEmailKind.ResetPassword, 'person@example.com')).toEqual(sendError);
  });

  it('resolves to null when the directory has no send function', async () => {
    vi.mocked(eventBus.publishAndWaitForResponse).mockResolvedValue(null);

    expect(await sendDevUserDirectoryEmail(userDirectory, UserDirectoryEmailKind.ResetPassword, 'person@example.com')).toBeNull();
  });

  it('asks nobody when nothing is listening, so it never waits forever', async () => {
    vi.mocked(eventBus.listenerCount).mockReturnValue(0);

    expect(await sendDevUserDirectoryEmail(userDirectory, UserDirectoryEmailKind.ResetPassword, 'person@example.com')).toBeNull();
    expect(eventBus.publishAndWaitForResponse).not.toHaveBeenCalled();
  });
});
