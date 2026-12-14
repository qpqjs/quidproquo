import { defineUserDirectory, QpqRuntimeType } from '@qpqjs/core';
import { buildTestQpqConfig } from '@qpqjs/testing';
import { UserDirectoryEmailKind } from '@qpqjs/webserver';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { USER_DIRECTORY_EMAIL_BUS_EVENT } from '../actionProcessor/core/event/userDirectoryEmail/USER_DIRECTORY_EMAIL_BUS_EVENT';
import { UserDirectoryEmailRequest } from '../actionProcessor/core/event/userDirectoryEmail/UserDirectoryEmailRequest';
import { eventBus, processEvent } from '../logic';
import { userDirectoryEmailImplementation } from './userDirectoryEmailImplementation';

vi.mock('../logic', async (importOriginal: () => Promise<unknown>) => ({
  ...((await importOriginal()) as typeof import('../logic')),
  eventBus: { on: vi.fn(), emit: vi.fn() },
  processEvent: vi.fn(),
}));

const sendRuntime = '/entry/auth/sendEmail::sendEmail';

const buildDevServerConfig = (settings: any[]): any => ({
  qpqConfigs: [buildTestQpqConfig(settings)],
  dynamicModuleLoader: vi.fn(),
});

const buildRequest = (overrides: Partial<UserDirectoryEmailRequest> = {}): UserDirectoryEmailRequest => ({
  serviceName: 'test-module',
  directoryName: 'directory',
  record: {
    kind: UserDirectoryEmailKind.ResetPassword,
    code: '123456',
    email: 'person@example.com',
    username: 'person@example.com',
    userAttributes: { email: 'person@example.com' },
  },
  ...overrides,
});

/** Starts the listener and returns the handler it registered on the bus. */
const startImplementation = async (settings: any[]) => {
  await userDirectoryEmailImplementation(buildDevServerConfig(settings));

  const call = vi.mocked(eventBus.on).mock.calls.find(([type]: any[]) => type === USER_DIRECTORY_EMAIL_BUS_EVENT)!;
  return call[1] as (request: UserDirectoryEmailRequest, correlation: string) => Promise<void>;
};

describe('userDirectoryEmailImplementation', () => {
  beforeEach(() => vi.clearAllMocks());

  it("runs the owning directory's send function and answers with the story result", async () => {
    const storyResult = { result: undefined };
    vi.mocked(processEvent).mockResolvedValue(storyResult as any);
    const handler = await startImplementation([defineUserDirectory('directory', { legacyPreferredUsernameEmail: false, emailSender: sendRuntime })]);

    const request = buildRequest();
    await handler(request, 'reply-1');

    const [message, , , , runtimeType] = vi.mocked(processEvent).mock.calls[0];
    expect(message).toEqual({ storySession: { depth: 0, context: {} }, runtime: sendRuntime, record: request.record });
    expect(runtimeType).toBe(QpqRuntimeType.SEND_EMAIL_EVENT);
    expect(eventBus.emit).toHaveBeenCalledWith('reply-1', storyResult);
  });

  it('answers null without running anything when the directory has no send function', async () => {
    const handler = await startImplementation([defineUserDirectory('directory', { legacyPreferredUsernameEmail: false })]);

    await handler(buildRequest(), 'reply-2');

    expect(processEvent).not.toHaveBeenCalled();
    expect(eventBus.emit).toHaveBeenCalledWith('reply-2', null);
  });

  it('answers null when no service by that name is running', async () => {
    const handler = await startImplementation([defineUserDirectory('directory', { legacyPreferredUsernameEmail: false, emailSender: sendRuntime })]);

    await handler(buildRequest({ serviceName: 'somewhere-else' }), 'reply-3');

    expect(processEvent).not.toHaveBeenCalled();
    expect(eventBus.emit).toHaveBeenCalledWith('reply-3', null);
  });
});
