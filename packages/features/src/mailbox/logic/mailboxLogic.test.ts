import { Action, DateActionType, FileActionType, GuidActionType, KeyValueStoreActionType, LogActionType, Nullable } from '@qpqjs/core';
import { runStory } from '@qpqjs/testing';
import { EmailMessage } from '@qpqjs/webserver';

import { describe, expect, it } from 'vitest';

import { MAILBOX_DRIVE } from '../constants/MAILBOX_DRIVE';
import { MailboxMessage } from '../models/MailboxMessage';
import { askMailboxAttachmentUrl } from './askMailboxAttachmentUrl';
import { askMailboxDeleteMessage } from './askMailboxDeleteMessage';
import { askMailboxReadMessage } from './askMailboxReadMessage';
import { askMailboxRequireMessage } from './askMailboxRequireMessage';
import { askMailboxStoreMessage } from './askMailboxStoreMessage';
import { isValidMailboxName } from './isValidMailboxName';
import { mailboxExpiry } from './mailboxExpiry';

const email = (overrides: Partial<EmailMessage> = {}): EmailMessage => ({
  recipients: ['support@example.com'],
  from: [{ address: 'ada@example.org', name: 'Ada' }],
  to: [{ address: 'support@example.com' }],
  cc: [],
  replyTo: [],
  subject: 'hello',
  text: 'the secret text body',
  html: '<p>the secret html body</p>',
  date: '2026-01-01T00:00:00.000Z',
  attachments: [
    { filename: '../../evil.html', mimeType: 'text/html', base64Data: 'QUJD' },
    { mimeType: 'image/png', base64Data: 'QUJDRA==' },
  ],
  authentication: { spf: 'pass', dkim: 'fail' },
  ...overrides,
});

const stored = (overrides: Partial<MailboxMessage> = {}): MailboxMessage => ({
  id: 'm1',
  mailbox: 'support',
  receivedAt: '2026-01-02T00:00:00.000Z',
  from: [],
  to: [],
  cc: [],
  replyTo: [],
  recipients: [],
  subject: 'hello',
  authentication: {},
  hasText: true,
  hasHtml: false,
  attachments: [{ index: 0, filename: 'report.pdf', mimeType: 'application/pdf', sizeBytes: 3 }],
  read: false,
  ...overrides,
});

type Recorded = { type: string; payload: any };

// Runs a story against in-memory processors and records every action in order, so a test can
// assert on what was written, where, and in which order.
const run = <T>(story: Generator<any, T, any>, row: Nullable<MailboxMessage> = null) => {
  const actions: Recorded[] = [];
  const record =
    (result?: unknown) =>
    (action: Action<any>): unknown => {
      actions.push({ type: action.type, payload: action.payload });

      return result;
    };

  const result = runStory(story, {
    [GuidActionType.NewSortable]: record('m1'),
    [DateActionType.Now]: record('2026-01-02T00:00:00.000Z'),
    [LogActionType.RedactString]: record(),
    [FileActionType.WriteObjectJson]: record(),
    [FileActionType.WriteBinaryContents]: record(),
    [FileActionType.ReadObjectJson]: record({ text: 'the secret text body' }),
    [FileActionType.Delete]: record(),
    [FileActionType.GenerateTemporarySecureUrl]: record('https://files.example/signed'),
    [KeyValueStoreActionType.Upsert]: record(),
    [KeyValueStoreActionType.Get]: record(row),
    [KeyValueStoreActionType.Delete]: record(),
  });

  return { result, actions, of: (type: string) => actions.filter((action) => action.type === type) };
};

describe('askMailboxStoreMessage', () => {
  it('writes the bodies and attachments to the drive, then the index row last', () => {
    const { result, actions, of } = run(askMailboxStoreMessage('support', null, email()));

    expect(of(FileActionType.WriteObjectJson)[0]!.payload).toMatchObject({
      drive: MAILBOX_DRIVE,
      filepath: 'support/m1/body.json',
      data: { text: 'the secret text body', html: '<p>the secret html body</p>' },
    });
    expect(actions[actions.length - 1]!.type).toBe(KeyValueStoreActionType.Upsert);
    expect(result).toMatchObject({
      id: 'm1',
      mailbox: 'support',
      receivedAt: '2026-01-02T00:00:00.000Z',
      subject: 'hello',
      sentAt: '2026-01-01T00:00:00.000Z',
      authentication: { spf: 'pass', dkim: 'fail' },
      hasText: true,
      hasHtml: true,
      read: false,
    });
    expect(result.ttl).toBeUndefined();
  });

  it('never keeps a body in the index row', () => {
    const { of } = run(askMailboxStoreMessage('support', null, email()));

    expect(JSON.stringify(of(KeyValueStoreActionType.Upsert)[0]!.payload)).not.toContain('secret');
  });

  // Security: a sender's file name and type are untrusted. Neither may shape the stored path
  // or the stored content type.
  it('stores attachments by position with a neutral type, whatever the sender claimed', () => {
    const { result, of } = run(askMailboxStoreMessage('support', null, email()));
    const writes = of(FileActionType.WriteBinaryContents).map((action) => action.payload);

    expect(writes.map((write) => write.filepath)).toEqual(['support/m1/attachments/0', 'support/m1/attachments/1']);
    expect(writes.every((write) => write.data.mimetype === 'application/octet-stream')).toBe(true);
    expect(writes.every((write) => !JSON.stringify([write.filepath, write.data.filename]).includes('evil'))).toBe(true);
    expect(result.attachments).toEqual([
      { index: 0, filename: '../../evil.html', mimeType: 'text/html', sizeBytes: 3 },
      { index: 1, filename: 'attachment-2', mimeType: 'image/png', sizeBytes: 4 },
    ]);
  });

  // Security: bodies and attachment contents must be marked sensitive before any write can fail,
  // so the log viewer never shows what a mailbox holds.
  it('marks both bodies and every attachment as sensitive, the bodies before anything is written', () => {
    const { actions, of } = run(askMailboxStoreMessage('support', null, email()));

    expect(of(LogActionType.RedactString).map((action) => action.payload.value)).toEqual([
      'the secret text body',
      '<p>the secret html body</p>',
      'QUJD',
      'QUJDRA==',
    ]);
    expect(actions.slice(0, 2).every((action) => action.type === LogActionType.RedactString)).toBe(true);
  });

  it('gives the row an expiry only when the mailbox has a retention period', () => {
    const { result } = run(askMailboxStoreMessage('support', 30, email({ attachments: [] })));

    expect(result.ttl).toBe(Date.parse('2026-02-01T00:00:00.000Z') / 1000);
  });
});

describe('askMailboxRequireMessage', () => {
  it('returns a message that is in the mailbox', () => {
    expect(run(askMailboxRequireMessage('support', 'm1'), stored()).result.id).toBe('m1');
  });

  // Security: an id from another mailbox must look exactly like a missing one.
  it('refuses an id that belongs to another mailbox the same way as a missing one', () => {
    expect(() => run(askMailboxRequireMessage('sales', 'm1'), stored())).toThrow(/No such message/);
    expect(() => run(askMailboxRequireMessage('support', 'm1'), null)).toThrow(/No such message/);
  });
});

describe('askMailboxReadMessage', () => {
  it('returns the row with its bodies and marks the bodies sensitive', () => {
    const { result, of } = run(askMailboxReadMessage('support', 'm1'), stored());

    expect(result).toMatchObject({ id: 'm1', text: 'the secret text body' });
    expect(of(FileActionType.ReadObjectJson)[0]!.payload).toMatchObject({ drive: MAILBOX_DRIVE, filepath: 'support/m1/body.json' });
    expect(of(LogActionType.RedactString).map((action) => action.payload.value)).toEqual(['the secret text body']);
  });

  it('reads no file for a message in another mailbox', () => {
    const actions: string[] = [];

    expect(() =>
      runStory(askMailboxReadMessage('sales', 'm1'), {
        [KeyValueStoreActionType.Get]: () => stored(),
        [FileActionType.ReadObjectJson]: () => {
          actions.push('read');
        },
      }),
    ).toThrow(/No such message/);
    expect(actions).toEqual([]);
  });
});

describe('askMailboxDeleteMessage', () => {
  it('deletes the body and every attachment, then the index row', () => {
    const { actions, of } = run(askMailboxDeleteMessage('support', 'm1'), stored());

    expect(of(FileActionType.Delete)[0]!.payload).toMatchObject({
      drive: MAILBOX_DRIVE,
      filepaths: ['support/m1/body.json', 'support/m1/attachments/0'],
    });
    expect(actions.map((action) => action.type).slice(-2)).toEqual([FileActionType.Delete, KeyValueStoreActionType.Delete]);
  });

  it('deletes nothing for a message in another mailbox', () => {
    expect(() => run(askMailboxDeleteMessage('sales', 'm1'), stored())).toThrow(/No such message/);
  });
});

describe('askMailboxAttachmentUrl', () => {
  it('signs a short-lived download link for an attachment the message has', () => {
    const { result, of } = run(askMailboxAttachmentUrl('support', 'm1', 0), stored());

    expect(result).toBe('https://files.example/signed');
    expect(of(FileActionType.GenerateTemporarySecureUrl)[0]!.payload).toMatchObject({
      drive: MAILBOX_DRIVE,
      filepath: 'support/m1/attachments/0',
      expirationMs: 60000,
      downloadFilename: 'report.pdf',
    });
  });

  it('refuses an attachment the message does not have', () => {
    expect(() => run(askMailboxAttachmentUrl('support', 'm1', 5), stored())).toThrow(/No such attachment/);
  });
});

describe('mailboxExpiry', () => {
  it('is undefined when messages are kept until deleted', () => {
    expect(mailboxExpiry('2026-01-02T00:00:00.000Z', null)).toBeUndefined();
  });

  it('is the arrival time plus the retention period, in seconds', () => {
    expect(mailboxExpiry('2026-01-02T00:00:00.000Z', 1)).toBe(Date.parse('2026-01-03T00:00:00.000Z') / 1000);
  });
});

describe('isValidMailboxName', () => {
  it.each(['support', 'contact-us', 'team2'])('accepts "%s"', (name: string) => {
    expect(isValidMailboxName(name)).toBe(true);
  });

  // A name becomes part of file paths and route paths.
  it.each(['', 'Support', 'a/b', '../x', 'a b', '-a', 'a-', 'a--b', 'a.b'])('refuses "%s"', (name: string) => {
    expect(isValidMailboxName(name)).toBe(false);
  });
});
