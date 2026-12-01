import { askConfigGetGlobal, askFileWriteObjectJson, AskResponse, FileExtractTextResult } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';

/** Saves the text of one of a chat's files beside it, page by page, so it is only ever read out of the file once. */
export function* askEventDocAiChatFilePagesWrite(docId: string, chatId: string, fileId: string, pages: FileExtractTextResult): AskResponse<void> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  yield* askFileWriteObjectJson<FileExtractTextResult>(
    drive,
    eventDocAiChatFilePath(docId, chatId, fileId, EventDocAiChatFilePart.Pages),
    pages,
    undefined,
    scope,
  );
}
