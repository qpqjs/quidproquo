import { askCatch, AskResponse, Nullable } from '@qpqjs/core';

import type { EventDocAiChatFileRegion } from '../models';
import { askEventDocAiChatFilePagesLoad } from './askEventDocAiChatFilePagesLoad';
import { askEventDocAiChatFileResolve } from './askEventDocAiChatFileResolve';
import { findEventDocAiChatFileRegion } from './findEventDocAiChatFileRegion';
import { isEventDocAiChatFileWithPages } from './isEventDocAiChatFileWithPages';

/**
 * Where a line of one of the chat's files sits, from the short name readPages gave it. It is for a tool that keeps
 * where a value was read from, so the person can be shown the place in the document. The file id and the line's name
 * are whatever a model sent: the file must be one a message in this chat carries, and the line must be one its pages
 * have. Anything else answers null, never a failure, since a missing place is no reason to stop the tool that asked.
 */
export function* askEventDocAiChatFileRegionResolve(
  docId: string,
  chatId: string,
  fileId: unknown,
  lineRef: unknown,
): AskResponse<Nullable<EventDocAiChatFileRegion>> {
  const file = yield* askCatch(askEventDocAiChatFileResolve(docId, chatId, fileId));

  if (!file.success || !isEventDocAiChatFileWithPages(file.result.mediaType)) {
    return null;
  }

  const text = yield* askCatch(askEventDocAiChatFilePagesLoad(docId, chatId, file.result.fileId, file.result.mediaType));

  return text.success ? findEventDocAiChatFileRegion(file.result.fileId, text.result, lineRef) : null;
}
