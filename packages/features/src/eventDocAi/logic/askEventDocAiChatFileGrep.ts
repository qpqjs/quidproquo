import { AiToolTextResponse, AskResponse, buildAiToolTextResponse } from '@qpqjs/core';

import { askEventDocAiChatFileTextOpen } from './askEventDocAiChatFileTextOpen';
import { buildEventDocAiChatFileGrepAnswer } from './buildEventDocAiChatFileGrepAnswer';
import { getEventDocAiGrepPatternProblem } from './getEventDocAiGrepPatternProblem';

/** The grep tool: searches one of the chat's files for a pattern. The pattern is checked before any file is opened. */
export function* askEventDocAiChatFileGrep(docId: string, chatId: string, fileId: unknown, pattern: unknown): AskResponse<AiToolTextResponse> {
  const problem = getEventDocAiGrepPatternProblem(pattern);

  if (problem) {
    return buildAiToolTextResponse(problem);
  }

  const opened = yield* askEventDocAiChatFileTextOpen(docId, chatId, fileId);

  return buildAiToolTextResponse(
    'refusal' in opened ? opened.refusal : buildEventDocAiChatFileGrepAnswer(opened.file, opened.text, pattern as string),
  );
}
