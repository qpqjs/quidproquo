import { AiToolMediaResponse, AiToolTextResponse, AskResponse, buildAiToolTextResponse } from '@qpqjs/core';

import { askEventDocAiRead } from '../../context';
import { askEventDocAiChatFileReadWhole } from '../../logic/askEventDocAiChatFileReadWhole';

/**
 * The readWholeFile tool. The document and chat come from the trusted context the turn provides, never from the model,
 * so the model can only ever reach a file of the chat it is running in.
 */
export function* qpqEventDocAiChatFileReadWhole(payload: { fileId?: unknown }): AskResponse<AiToolMediaResponse | AiToolTextResponse> {
  const { docId, chatId } = yield* askEventDocAiRead();

  if (!chatId) {
    return buildAiToolTextResponse('There is no chat here, so there are no files to read.');
  }

  return yield* askEventDocAiChatFileReadWhole(docId, chatId, payload?.fileId);
}
