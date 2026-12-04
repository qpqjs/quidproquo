import { ConfigActionType, KeyValueStoreActionType } from '@qpqjs/core';
import { runStory } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import type { EventDocAiChatSummary } from '../models';
import { askEventDocAiChatList } from './askEventDocAiChatList';

const chatOf = (chatId: string, updatedAt: string): EventDocAiChatSummary =>
  ({ docId: 'doc-1', chatId, name: chatId, createdAt: updatedAt, updatedAt, createdByUserId: 'user-1' }) as EventDocAiChatSummary;

describe('askEventDocAiChatList', () => {
  it('answers the chats most recently touched first', () => {
    const chats = runStory(askEventDocAiChatList('doc-1'), {
      [ConfigActionType.GetGlobal]: 'chat-list-store',
      [KeyValueStoreActionType.Query]: { items: [chatOf('older', '2026-01-01T00:00:00.000Z'), chatOf('newer', '2026-01-02T00:00:00.000Z')] },
    });

    expect(chats.map((chat) => chat.chatId)).toEqual(['newer', 'older']);
  });

  it('reads every page before sorting, so the newest chat is first even when it is on a later page', () => {
    const pages = [
      { items: [chatOf('older', '2026-01-01T00:00:00.000Z')], nextPageKey: 'page-2' },
      { items: [chatOf('newest', '2026-01-03T00:00:00.000Z'), chatOf('newer', '2026-01-02T00:00:00.000Z')] },
    ];
    const asked: unknown[] = [];

    const chats = runStory(askEventDocAiChatList('doc-1'), {
      [ConfigActionType.GetGlobal]: 'chat-list-store',
      [KeyValueStoreActionType.Query]: (action: { payload: { options?: { nextPageKey?: string } } }) => {
        asked.push(action.payload.options?.nextPageKey);

        return pages[asked.length - 1];
      },
    });

    expect(asked).toEqual([undefined, 'page-2']);
    expect(chats.map((chat) => chat.chatId)).toEqual(['newest', 'newer', 'older']);
  });
});
