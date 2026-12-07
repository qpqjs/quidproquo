import { ConfigActionType, FileActionType, InlineFunctionActionType, LogActionType } from '@qpqjs/core';
import { runStory, throwsError } from '@qpqjs/testing';

import { describe, expect, it, vi } from 'vitest';

import { EmailActionType } from '../../../../actions/email/EmailActionType';
import { onCreate } from './onCreate';

const event = { driveName: 'inbox-drive', filePaths: ['msg-1.eml'] } as any;

const parsed = {
  recipients: ['inbox@example.com'],
  from: [{ address: 'a@x.example' }],
  to: [],
  cc: [],
  replyTo: [],
  subject: 's',
  attachments: [],
  authentication: {},
};

// Security regression: a message is deleted from the receiving drive only after its handler ran; a handler failure leaves
// the object for the lifecycle sweep instead of silently dropping mail, and the handler is always the configured one.
describe('emailReceiving onCreate', () => {
  it('parses, hands the message to the configured handler, then deletes the object', () => {
    const deletes = vi.fn(() => undefined);
    const executed: string[] = [];

    runStory(onCreate(event), {
      [ConfigActionType.GetGlobal]: 'onEmailFn',
      [FileActionType.ReadBinaryContents]: { base64Data: 'AA==', mimeType: 'message/rfc822', filename: 'msg-1.eml' },
      [LogActionType.RedactString]: () => undefined,
      [EmailActionType.Parse]: parsed,
      [InlineFunctionActionType.Execute]: (action: any) => {
        executed.push(action.payload.functionName);
        return undefined;
      },
      [FileActionType.Delete]: deletes,
    });

    expect(executed).toEqual(['onEmailFn']);
    expect(deletes).toHaveBeenCalledTimes(1);
  });

  // Security: the log viewer must never show what a message says. The raw message is marked
  // sensitive before it is parsed, and the parsed bodies and attachments before the handler runs.
  it('marks the raw message, both bodies and every attachment as sensitive before the handler runs', () => {
    const order: string[] = [];

    runStory(onCreate(event), {
      [ConfigActionType.GetGlobal]: 'onEmailFn',
      [FileActionType.ReadBinaryContents]: { base64Data: 'UkFX', mimeType: 'message/rfc822', filename: 'msg-1.eml' },
      [LogActionType.RedactString]: (action: any) => {
        order.push(`redact:${action.payload.value}`);
        return undefined;
      },
      [EmailActionType.Parse]: () => {
        order.push('parse');
        return { ...parsed, text: 'plain words', html: '<p>rich words</p>', attachments: [{ mimeType: 'text/plain', base64Data: 'RklMRQ==' }] };
      },
      [InlineFunctionActionType.Execute]: () => {
        order.push('handler');
        return undefined;
      },
      [FileActionType.Delete]: () => undefined,
    });

    expect(order).toEqual(['redact:UkFX', 'parse', 'redact:plain words', 'redact:<p>rich words</p>', 'redact:RklMRQ==', 'handler']);
  });

  it('keeps the object when the handler throws', () => {
    const deletes = vi.fn(() => undefined);

    expect(() =>
      runStory(onCreate(event), {
        [ConfigActionType.GetGlobal]: 'onEmailFn',
        [FileActionType.ReadBinaryContents]: { base64Data: 'AA==', mimeType: 'message/rfc822', filename: 'msg-1.eml' },
        [LogActionType.RedactString]: () => undefined,
        [EmailActionType.Parse]: parsed,
        [InlineFunctionActionType.Execute]: () => throwsError('GenericError', 'handler exploded'),
        [FileActionType.Delete]: deletes,
      }),
    ).toThrow(/handler exploded/);
    expect(deletes).not.toHaveBeenCalled();
  });
});
