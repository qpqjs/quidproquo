import { Action, ConfigActionType, DateActionType, FileActionType, GuidActionType, KeyValueStoreActionType, LogActionType } from '@qpqjs/core';
import { runStory } from '@qpqjs/testing';
import { DnsActionType, EmailMessage } from '@qpqjs/webserver';

import { describe, expect, it } from 'vitest';

import { MAILBOX_NAME_GLOBAL } from '../../constants/MAILBOX_NAME_GLOBAL';
import { MAILBOX_RETENTION_DAYS_GLOBAL } from '../../constants/MAILBOX_RETENTION_DAYS_GLOBAL';
import { MAILBOX_ROOT_ADDRESSES_GLOBAL } from '../../constants/MAILBOX_ROOT_ADDRESSES_GLOBAL';
import { onMailboxEmail } from './onMailboxEmail';

const GLOBALS: Record<string, unknown> = {
  [MAILBOX_NAME_GLOBAL]: 'support',
  [MAILBOX_RETENTION_DAYS_GLOBAL]: null,
  [MAILBOX_ROOT_ADDRESSES_GLOBAL]: ['support', 'help'],
};

const email = (recipients: string[]): EmailMessage => ({
  recipients,
  from: [{ address: 'ada@example.org' }],
  to: [{ address: 'support@example.com' }],
  cc: [],
  replyTo: [],
  subject: 'hello',
  text: 'body',
  attachments: [],
  authentication: {},
});

// Runs the handler for a message delivered to the given addresses and answers what it stored.
const deliver = (recipients: string[]) => {
  const stored: unknown[] = [];

  runStory(onMailboxEmail({ message: email(recipients) }), {
    [ConfigActionType.GetGlobal]: (action: Action<{ globalName: string }>) => GLOBALS[action.payload!.globalName],
    [DnsActionType.ResolveHosts]: () => ['development.example.com', 'development.example.org'],
    [GuidActionType.NewSortable]: () => 'm1',
    [DateActionType.Now]: () => '2026-01-02T00:00:00.000Z',
    [LogActionType.RedactString]: () => undefined,
    [FileActionType.WriteObjectJson]: () => undefined,
    [KeyValueStoreActionType.Upsert]: (action: Action<{ item: unknown }>) => {
      stored.push(action.payload!.item);
    },
  });

  return stored;
};

describe('onMailboxEmail', () => {
  it.each([
    ['one of its addresses at the site root', ['support@development.example.com']],
    ['another of its addresses, on another root', ['help@development.example.org']],
    ['its address written in another case', ['Support@Development.Example.com']],
    ['its address among others', ['someone@inbox.development.example.com', 'support@development.example.com']],
  ])('keeps a message delivered to %s', (_label: string, recipients: string[]) => {
    expect(deliver(recipients)).toMatchObject([{ id: 'm1', mailbox: 'support' }]);
  });

  // Security: the receiver is handed mail for any address at the receiving domain, so anyone can
  // reach the handler. Only mail for the mailbox's own full addresses may be kept.
  it.each([
    ['any address at the receiving domain', ['anything@inbox.development.example.com']],
    ['its own name at the receiving domain', ['support@inbox.development.example.com']],
    ['its own name at a host that is not the site root', ['support@example.com']],
    ['an address the mailbox does not name', ['sales@development.example.com']],
    ['nobody', []],
  ])('stores nothing for a message delivered to %s', (_label: string, recipients: string[]) => {
    expect(deliver(recipients)).toEqual([]);
  });
});
