import { askCatch, AskResponse } from '@qpqjs/core';

import type { EventDocAiChatFileOpened } from '../types/EventDocAiChatFileOpened';
import { askEventDocAiChatFileResolve } from './askEventDocAiChatFileResolve';

/**
 * Finds the file a tool was asked about. A model sends the id, so it may be wrong, made up, or one a file told it
 * to try: only a file a message in this chat carries is found. Anything else is answered as a sentence, so the
 * model can correct itself and the turn carries on.
 */
export function* askEventDocAiChatFileOpen(docId: string, chatId: string, fileId: unknown): AskResponse<EventDocAiChatFileOpened> {
  const resolved = yield* askCatch(askEventDocAiChatFileResolve(docId, chatId, fileId));

  return resolved.success
    ? { file: resolved.result }
    : { refusal: 'There is no file with that id in this chat. Use an id from an <attachments> block in this conversation.' };
}
