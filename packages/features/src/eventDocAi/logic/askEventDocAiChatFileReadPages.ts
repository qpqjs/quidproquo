import { AiToolTextResponse, AskResponse, buildAiToolTextResponse } from '@qpqjs/core';

import { askEventDocAiChatFileTextOpen } from './askEventDocAiChatFileTextOpen';
import { buildEventDocAiChatFileReadPagesAnswer } from './buildEventDocAiChatFileReadPagesAnswer';

/** The readPages tool: answers the text of some pages of one of the chat's files. */
export function* askEventDocAiChatFileReadPages(
  docId: string,
  chatId: string,
  fileId: unknown,
  from: unknown,
  to: unknown,
): AskResponse<AiToolTextResponse> {
  const opened = yield* askEventDocAiChatFileTextOpen(docId, chatId, fileId);

  return buildAiToolTextResponse('refusal' in opened ? opened.refusal : buildEventDocAiChatFileReadPagesAnswer(opened.file, opened.text, from, to));
}
