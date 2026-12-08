import { ConfigActionType, EventActionType, LogActionType, SystemActionType } from '@qpqjs/core';
import { runStory } from '@qpqjs/testing';
import { UserDirectoryEmailKind } from '@qpqjs/webserver';

import { describe, expect, it } from 'vitest';

import { askProcessCustomEmailSenderEvent } from './askProcessCustomEmailSenderEvent';
import { EventInput } from './types';

const record = { kind: UserDirectoryEmailKind.ResetPassword, code: '123456', email: 'a@b.com', username: 'USER', userAttributes: {} };

describe('askProcessCustomEmailSenderEvent', () => {
  it("marks the code as redacted after the records are read and before the directory's function runs", () => {
    const order: string[] = [];
    const redacted: string[] = [];
    // Every action is answered by the test, so the event and context only need to be passed along.
    const [event, context] = [{ triggerSource: 'CustomEmailSender_ForgotPassword' }, {}] as unknown as EventInput;

    const result = runStory(askProcessCustomEmailSenderEvent(event, context), {
      [ConfigActionType.GetGlobal]: '1.0.0',
      [EventActionType.GetRecords]: () => {
        order.push('getRecords');
        return [record];
      },
      [LogActionType.RedactString]: (action: { payload: { value: string } }) => {
        order.push('redact');
        redacted.push(action.payload.value);
      },
      [EventActionType.MatchStory]: { runtime: '/entry/email::sendEmail' },
      [EventActionType.AutoRespond]: null,
      [EventActionType.GetStorySession]: null,
      [SystemActionType.ExecuteStory]: () => {
        order.push('send');
      },
      [EventActionType.TransformResponseResult]: event,
    });

    expect(redacted).toEqual(['123456']);
    expect(order).toEqual(['getRecords', 'redact', 'send']);
    expect(result).toBe(event);
  });
});
