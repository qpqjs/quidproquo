import { askKeyValueStoreQuery, AskResponse, kvsEqual } from '@qpqjs/core';

import { MAILBOX_MESSAGE_PAGE_SIZE } from '../constants/MAILBOX_MESSAGE_PAGE_SIZE';
import { MAILBOX_MESSAGE_STORE } from '../constants/MAILBOX_MESSAGE_STORE';
import { MAILBOX_MESSAGE_STORE_MAILBOX_INDEX } from '../constants/MAILBOX_MESSAGE_STORE_MAILBOX_INDEX';
import { MailboxMessage } from '../models/MailboxMessage';
import { MailboxMessagePage } from '../models/MailboxMessagePage';

/** One page of a mailbox's index rows, newest first. */
export function* askMailboxMessagesPage(mailbox: string, nextPageKey?: string): AskResponse<MailboxMessagePage> {
  const page = yield* askKeyValueStoreQuery<MailboxMessage>(MAILBOX_MESSAGE_STORE, kvsEqual('mailbox', mailbox), {
    indexName: MAILBOX_MESSAGE_STORE_MAILBOX_INDEX,
    sortAscending: false,
    limit: MAILBOX_MESSAGE_PAGE_SIZE,
    nextPageKey,
  });

  return { items: page.items, nextPageKey: page.nextPageKey };
}
