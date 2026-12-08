import { ErrorTypeEnum, EventActionType } from '@qpqjs/core';
import { buildTestQpqConfig, invokeProcessor, noopDynamicModuleLoader } from '@qpqjs/testing';
import { UserDirectoryEmailKind } from '@qpqjs/webserver';

import { describe, expect, it } from 'vitest';

import { getUserDirectoryEmailEventProcessor } from './getUserDirectoryEmailEventProcessor';
import { UserDirectoryEmailMessageWithSession } from './types';

const message: UserDirectoryEmailMessageWithSession = {
  storySession: { depth: 0, context: {} },
  runtime: '/entry/auth/sendEmail::sendEmail',
  record: {
    kind: UserDirectoryEmailKind.ResetPassword,
    code: '123456',
    email: 'person@example.com',
    username: 'person@example.com',
    userAttributes: { email: 'person@example.com' },
  },
};

const getProcessors = () => getUserDirectoryEmailEventProcessor(buildTestQpqConfig(), noopDynamicModuleLoader);

describe('userDirectoryEmail getUserDirectoryEmailEventProcessor', () => {
  it('composes a processor for every event action', async () => {
    const processors = await getProcessors();

    expect(Object.keys(processors).sort()).toEqual(
      [
        EventActionType.AutoRespond,
        EventActionType.GetRecords,
        EventActionType.GetStorySession,
        EventActionType.MatchStory,
        EventActionType.TransformResponseResult,
      ].sort(),
    );
  });

  it('hands back the one email the message carries', async () => {
    const processors = await getProcessors();

    const [records, error] = await invokeProcessor(processors[EventActionType.GetRecords]!, { eventParams: [message] });

    expect(error).toBeUndefined();
    expect(records).toEqual([message.record]);
  });

  it('matches the send function carried by the message', async () => {
    const processors = await getProcessors();

    const [match, error] = await invokeProcessor(processors[EventActionType.MatchStory]!, { eventParams: [message], qpqEventRecord: message.record });

    expect(error).toBeUndefined();
    expect(match).toEqual({ runtime: '/entry/auth/sendEmail::sendEmail', runtimeOptions: {} });
  });

  it('answers nothing when the send worked', async () => {
    const processors = await getProcessors();

    const [result, error] = await invokeProcessor(processors[EventActionType.TransformResponseResult]!, {
      eventParams: [message],
      qpqEventRecordResponses: [{ success: true, result: undefined }],
    });

    expect(error).toBeUndefined();
    expect(result).toBeUndefined();
  });

  it('passes a failed send on as the error', async () => {
    const processors = await getProcessors();

    const [, error] = await invokeProcessor(processors[EventActionType.TransformResponseResult]!, {
      eventParams: [message],
      qpqEventRecordResponses: [{ success: false, error: { errorType: ErrorTypeEnum.GenericError, errorText: 'mail is down' } }],
    });

    expect(error).toMatchObject({ errorType: ErrorTypeEnum.GenericError, errorText: 'mail is down' });
  });

  it('fails when there is no record response at all', async () => {
    const processors = await getProcessors();

    const [, error] = await invokeProcessor(processors[EventActionType.TransformResponseResult]!, {
      eventParams: [message],
      qpqEventRecordResponses: [],
    });

    expect(error).toMatchObject({ errorType: ErrorTypeEnum.GenericError });
  });
});
