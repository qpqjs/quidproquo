import { askCatch, askConfigGetGlobal, askFileReadObjectJson, AskResponse, FileExtractTextResult, Nullable } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';

/** The text of one of a chat's files, page by page, as it was saved the first time it was read, or null when it has not been read yet. */
export function* askEventDocAiChatFilePagesRead(docId: string, chatId: string, fileId: string): AskResponse<Nullable<FileExtractTextResult>> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  const read = yield* askCatch(
    askFileReadObjectJson<FileExtractTextResult>(drive, eventDocAiChatFilePath(docId, chatId, fileId, EventDocAiChatFilePart.Pages), scope),
  );

  return read.success ? read.result : null;
}
