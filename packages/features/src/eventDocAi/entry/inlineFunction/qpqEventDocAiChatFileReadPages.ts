import { AiToolTextResponse, AskResponse, buildAiToolTextResponse } from '@qpqjs/core';

import { askEventDocAiRead } from '../../context';
import { askEventDocAiChatFileReadPages } from '../../logic/askEventDocAiChatFileReadPages';

/**
 * The readPages tool. The document and chat come from the trusted context the turn provides, never from the model,
 * so the model can only ever reach a file of the chat it is running in.
 */
export function* qpqEventDocAiChatFileReadPages(payload: { fileId?: unknown; from?: unknown; to?: unknown }): AskResponse<AiToolTextResponse> {
  const { docId, chatId } = yield* askEventDocAiRead();

  if (!chatId) {
    return buildAiToolTextResponse('There is no chat here, so there are no files to read.');
  }

  return yield* askEventDocAiChatFileReadPages(docId, chatId, payload?.fileId, payload?.from, payload?.to);
}
