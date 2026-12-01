import { AiToolTextResponse, AskResponse, buildAiToolTextResponse } from '@qpqjs/core';

import { askEventDocAiRead } from '../../context';
import { askEventDocAiChatFileGrep } from '../../logic/askEventDocAiChatFileGrep';

/**
 * The grep tool. The document and chat come from the trusted context the turn provides, never from the model,
 * so the model can only ever reach a file of the chat it is running in.
 */
export function* qpqEventDocAiChatFileGrep(payload: { fileId?: unknown; pattern?: unknown }): AskResponse<AiToolTextResponse> {
  const { docId, chatId } = yield* askEventDocAiRead();

  if (!chatId) {
    return buildAiToolTextResponse('There is no chat here, so there are no files to read.');
  }

  return yield* askEventDocAiChatFileGrep(docId, chatId, payload?.fileId, payload?.pattern);
}
