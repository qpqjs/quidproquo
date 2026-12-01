import { AskResponse, askThrowError, ErrorTypeEnum } from '@qpqjs/core';

import { askEventDocAiChatRowsQueryAll } from '../data/askEventDocAiChatRowsQueryAll';
import type { EventDocAiAttachment } from '../models';
import { EventDocAiChatRowKind } from '../models/EventDocAiChatRowKind';
import { isEventDocAiChatFileId } from './isEventDocAiChatFileId';

// One sentence for "not a file id" and "no such file here", so an id cannot be tested for by its refusal.
const NOT_IN_THIS_CHAT = 'That file is not part of this chat.';

/**
 * The one way to reach a file by its id: answers the file a message in this chat carries, or refuses. Everything
 * that takes a file id from a browser or from a model goes through here first, so no tool or request ever works
 * out a file's place from an id it has not been told is in the chat.
 *
 * The document and the chat are the caller's own context, never part of what was asked. The id must be the shape of
 * one, and a message already sent in this chat must name it: a file that was uploaded and never sent is not part
 * of the conversation, and another chat's file is not found at all.
 */
export function* askEventDocAiChatFileResolve(docId: string, chatId: string, fileId: unknown): AskResponse<EventDocAiAttachment> {
  if (!isEventDocAiChatFileId(fileId)) {
    return yield* askThrowError(ErrorTypeEnum.NotFound, NOT_IN_THIS_CHAT);
  }

  const rows = yield* askEventDocAiChatRowsQueryAll(docId, chatId);

  for (const row of rows) {
    if (row.kind === EventDocAiChatRowKind.File && row.attachment.fileId === fileId) {
      return row.attachment;
    }
  }

  return yield* askThrowError(ErrorTypeEnum.NotFound, NOT_IN_THIS_CHAT);
}
