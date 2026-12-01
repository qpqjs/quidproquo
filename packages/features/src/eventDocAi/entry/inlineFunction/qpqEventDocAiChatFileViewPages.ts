import { AiToolMediaResponse, AiToolTextResponse, AskResponse, buildAiToolTextResponse } from '@qpqjs/core';

import { askEventDocAiRead } from '../../context';
import { askEventDocAiChatFileViewPages } from '../../logic/askEventDocAiChatFileViewPages';

/**
 * The viewPages tool. The document and chat come from the trusted context the turn provides, never from the model,
 * so the model can only ever reach a file of the chat it is running in.
 */
export function* qpqEventDocAiChatFileViewPages(payload: {
  fileId?: unknown;
  from?: unknown;
  to?: unknown;
}): AskResponse<AiToolMediaResponse | AiToolTextResponse> {
  const { docId, chatId } = yield* askEventDocAiRead();

  if (!chatId) {
    return buildAiToolTextResponse('There is no chat here, so there are no files to read.');
  }

  return yield* askEventDocAiChatFileViewPages(docId, chatId, payload?.fileId, payload?.from, payload?.to);
}
