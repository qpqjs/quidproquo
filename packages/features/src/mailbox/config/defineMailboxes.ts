import { defineKeyValueStore, defineStorageDrive, QPQConfig } from '@qpqjs/core';
import { defineEmailReceiver } from '@qpqjs/webserver';

import { MAILBOX_DRIVE } from '../constants/MAILBOX_DRIVE';
import { MAILBOX_MESSAGE_STORE } from '../constants/MAILBOX_MESSAGE_STORE';
import { MAILBOX_MESSAGE_STORE_MAILBOX_INDEX } from '../constants/MAILBOX_MESSAGE_STORE_MAILBOX_INDEX';
import { MAILBOX_NAME_GLOBAL } from '../constants/MAILBOX_NAME_GLOBAL';
import { MAILBOX_RETENTION_DAYS_GLOBAL } from '../constants/MAILBOX_RETENTION_DAYS_GLOBAL';
import { MAILBOX_ROOT_ADDRESSES_GLOBAL } from '../constants/MAILBOX_ROOT_ADDRESSES_GLOBAL';
import { mailboxReceiverName } from '../constants/mailboxReceiverName';
import { isValidMailboxName } from '../logic/isValidMailboxName';
import { MailboxDefinition } from '../models/MailboxDefinition';
import { MailboxMessage } from '../models/MailboxMessage';
import { defineMailboxRoutes } from '../routes/defineMailboxRoutes';
import { MailboxesOptions } from '../types/MailboxesOptions';

/**
 * Stored mailboxes: each one receives at its root addresses (so the app's
 * defineEmailReceivingDomain needs `receiveAtRoot`) and keeps every message sent to them, to be
 * read through the routes at `basePath`. Mail for any other address is not kept. Declare every mailbox of a service in one call: they share one
 * index store and one drive.
 *
 * Mail is personal data from strangers, and the feature treats it that way: the drive is locked
 * down to the service, bodies are marked sensitive in the logs of the stories that handle them,
 * attachments are stored with a neutral type and only ever downloaded, and how long messages are
 * kept (`retentionDays`) has to be chosen. Showing a message's HTML is the reader's risk: a
 * client should show the text body, and render HTML only somewhere scripts and remote content
 * cannot run.
 */
export const defineMailboxes = (mailboxes: MailboxDefinition[], options: MailboxesOptions): QPQConfig => {
  const invalid = mailboxes.find((mailbox) => !isValidMailboxName(mailbox.name));
  if (invalid) {
    throw new Error(`Mailbox name "${invalid.name}" is invalid: use lower-case letters, digits and hyphens`);
  }

  const names = mailboxes.map((mailbox) => mailbox.name);
  const repeated = names.find((name, position) => names.indexOf(name) !== position);
  if (repeated !== undefined) {
    throw new Error(`Mailbox "${repeated}" is declared twice`);
  }

  const withoutAddress = mailboxes.find((mailbox) => mailbox.rootAddresses.length === 0);
  if (withoutAddress) {
    throw new Error(`Mailbox "${withoutAddress.name}" has no root addresses, so it would never receive anything`);
  }

  const { retentionDays, deleteOnRemove } = options;
  if (retentionDays !== null && (!Number.isInteger(retentionDays) || retentionDays < 1)) {
    throw new Error('Mailbox retentionDays must be a whole number of days, or null to keep messages until they are deleted');
  }

  return [
    defineKeyValueStore<MailboxMessage>(MAILBOX_MESSAGE_STORE, 'id', [], {
      indexes: [{ name: MAILBOX_MESSAGE_STORE_MAILBOX_INDEX, partitionKey: 'mailbox', sortKey: 'id' }],
      ttlAttribute: 'ttl',
      deleteOnRemove,
    }),

    defineStorageDrive(MAILBOX_DRIVE, {
      lockedDown: true,
      deleteOnRemove,
      lifecycleRules: retentionDays === null ? [] : [{ deleteAfterDays: retentionDays }],
    }),

    ...mailboxes.map((mailbox) =>
      defineEmailReceiver(mailboxReceiverName(mailbox.name), {
        rootAddresses: mailbox.rootAddresses,
        onEmail: {
          basePath: __dirname,
          relativePath: '../entry/inlineFunction/onMailboxEmail',
          functionName: 'onMailboxEmail',
          globals: {
            [MAILBOX_NAME_GLOBAL]: mailbox.name,
            [MAILBOX_RETENTION_DAYS_GLOBAL]: retentionDays,
            [MAILBOX_ROOT_ADDRESSES_GLOBAL]: mailbox.rootAddresses,
          },
        },
      }),
    ),

    defineMailboxRoutes(mailboxes, options),
  ];
};
