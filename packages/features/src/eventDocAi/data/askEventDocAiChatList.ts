import { askConfigGetGlobal, askKeyValueStoreQueryAll, AskResponse, kvsEqual } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_LIST_STORE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import type { EventDocAiChatSummary } from '../models';

// All chats for one document, most recently touched first. Every page of them is read before they are sorted: a
// document can gather more chats than one page holds, and sorting the first page alone would leave the newest out.
export function* askEventDocAiChatList(docId: string): AskResponse<EventDocAiChatSummary[]> {
  const store = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_LIST_STORE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  const chats = yield* askKeyValueStoreQueryAll<EventDocAiChatSummary>(store, kvsEqual('docId', docId), { scope });

  return [...chats].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
