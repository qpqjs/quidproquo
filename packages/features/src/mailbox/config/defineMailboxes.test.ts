import {
  InlineFunctionQPQConfigSetting,
  KeyValueStoreQPQConfigSetting,
  Nullable,
  QPQConfigSetting,
  QPQCoreConfigSettingType,
  QpqFunctionRuntimeAdvanced,
  StorageDriveQPQConfigSetting,
} from '@qpqjs/core';
import { EmailReceiverQPQWebServerConfigSetting, QPQWebServerConfigSettingType, RouteQPQWebServerConfigSetting } from '@qpqjs/webserver';

import { describe, expect, it } from 'vitest';

import { MAILBOX_DRIVE } from '../constants/MAILBOX_DRIVE';
import { MAILBOX_MESSAGE_STORE } from '../constants/MAILBOX_MESSAGE_STORE';
import { MailboxDefinition } from '../models/MailboxDefinition';
import { defineMailboxes } from './defineMailboxes';

const routeAuthSettings = { userDirectoryName: 'staff' };

const mailboxes: MailboxDefinition[] = [
  { name: 'support', rootAddresses: ['support', 'help'] },
  { name: 'sales', rootAddresses: ['sales'] },
];

const flatten = (retentionDays: Nullable<number> = null): QPQConfigSetting[] =>
  (defineMailboxes(mailboxes, { routeAuthSettings, retentionDays }) as unknown[]).flat(Infinity) as QPQConfigSetting[];

const ofType = <T extends QPQConfigSetting>(settings: QPQConfigSetting[], type: string): T[] =>
  settings.filter((setting) => setting.configSettingType === type) as T[];

describe('defineMailboxes', () => {
  it('declares one index store, keyed by id and listed per mailbox, with an expiry attribute', () => {
    const stores = ofType<KeyValueStoreQPQConfigSetting>(flatten(), QPQCoreConfigSettingType.keyValueStore);

    expect(stores).toHaveLength(1);
    expect(stores[0]!.keyValueStoreName).toBe(MAILBOX_MESSAGE_STORE);
    expect(stores[0]!.partitionKey.key).toBe('id');
    expect(stores[0]!.indexes).toMatchObject([{ name: 'mailbox', partitionKey: { key: 'mailbox' }, sortKey: { key: 'id' } }]);
    expect(stores[0]!.ttlAttribute).toBe('ttl');
  });

  // Security: the messages drive is readable by the owning service only.
  it('declares the messages drive locked down, with no expiry when messages are kept until deleted', () => {
    const drive = ofType<StorageDriveQPQConfigSetting>(flatten(), QPQCoreConfigSettingType.storageDrive).find(
      (candidate) => candidate.storageDrive === MAILBOX_DRIVE,
    );

    expect(drive!.lockedDown).toBe(true);
    expect(drive!.lifecycleRules ?? []).toEqual([]);
  });

  it('expires the drive files with the retention period when there is one', () => {
    const drive = ofType<StorageDriveQPQConfigSetting>(flatten(30), QPQCoreConfigSettingType.storageDrive).find(
      (candidate) => candidate.storageDrive === MAILBOX_DRIVE,
    );

    expect(drive!.lifecycleRules).toEqual([{ deleteAfterDays: 30 }]);
  });

  // Stored mail is only kept past its config when the app says so, and both halves of a message
  // (the index row and the files) must get the same answer.
  it.each([
    [undefined, undefined],
    [false, false],
    [true, true],
  ] as [boolean | undefined, boolean | undefined][])(
    'passes deleteOnRemove %s to both the store and the drive',
    (given: boolean | undefined, expected: boolean | undefined) => {
      const settings = (defineMailboxes(mailboxes, { routeAuthSettings, retentionDays: null, deleteOnRemove: given }) as unknown[]).flat(
        Infinity,
      ) as QPQConfigSetting[];

      const store = ofType<KeyValueStoreQPQConfigSetting>(settings, QPQCoreConfigSettingType.keyValueStore)[0]!;
      const drive = ofType<StorageDriveQPQConfigSetting>(settings, QPQCoreConfigSettingType.storageDrive).find(
        (candidate) => candidate.storageDrive === MAILBOX_DRIVE,
      )!;

      expect(store.deleteOnRemove).toBe(expected);
      expect(drive.deleteOnRemove).toBe(expected);
    },
  );

  it('declares one receiver per mailbox, taking only that mailbox root addresses', () => {
    const receivers = ofType<EmailReceiverQPQWebServerConfigSetting>(flatten(), QPQWebServerConfigSettingType.EmailReceiver);

    expect(receivers.map((receiver) => [receiver.name, receiver.rootAddresses])).toEqual([
      ['mailbox-support', ['support', 'help']],
      ['mailbox-sales', ['sales']],
    ]);
  });

  it('tells each receiver handler which mailbox it stores into, for how long and for which addresses', () => {
    const handlers = ofType<InlineFunctionQPQConfigSetting>(flatten(30), QPQCoreConfigSettingType.inlineFunction).map(
      (setting) => (setting.runtime as QpqFunctionRuntimeAdvanced).globals,
    );

    expect(handlers).toEqual([
      { 'qpq-mailbox-name': 'support', 'qpq-mailbox-retention-days': 30, 'qpq-mailbox-root-addresses': ['support', 'help'] },
      { 'qpq-mailbox-name': 'sales', 'qpq-mailbox-retention-days': 30, 'qpq-mailbox-root-addresses': ['sales'] },
    ]);
  });

  // Security: there is no public mailbox route. Every one carries the route auth it was given.
  it('puts every route behind the given route auth', () => {
    const routes = ofType<RouteQPQWebServerConfigSetting>(flatten(), QPQWebServerConfigSettingType.Route);

    expect(routes.map((route) => `${route.method} ${route.path}`)).toEqual([
      'GET /v1/mailbox',
      'GET /v1/mailbox/{mailbox}/messages',
      'GET /v1/mailbox/{mailbox}/messages/{id}',
      'POST /v1/mailbox/{mailbox}/messages/{id}/read',
      'DELETE /v1/mailbox/{mailbox}/messages/{id}',
      'GET /v1/mailbox/{mailbox}/messages/{id}/attachments/{index}',
    ]);
    expect(routes.every((route) => route.options.routeAuthSettings?.userDirectoryName === 'staff')).toBe(true);
  });

  it.each([
    [[{ name: 'Bad Name', rootAddresses: ['a'] }], /invalid/],
    [
      [
        { name: 'support', rootAddresses: ['a'] },
        { name: 'support', rootAddresses: ['b'] },
      ],
      /declared twice/,
    ],
    [[{ name: 'support', rootAddresses: [] }], /no root addresses/],
  ] as [MailboxDefinition[], RegExp][])('refuses a bad mailbox list (%#)', (bad: MailboxDefinition[], message: RegExp) => {
    expect(() => defineMailboxes(bad, { routeAuthSettings, retentionDays: null })).toThrow(message);
  });

  it.each([0, -1, 1.5])('refuses a retention of %s days', (retentionDays: number) => {
    expect(() => defineMailboxes(mailboxes, { routeAuthSettings, retentionDays })).toThrow(/retentionDays/);
  });
});
