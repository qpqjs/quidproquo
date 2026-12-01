import { askConfigGetGlobal, askFileExtractText, AskResponse, FileExtractTextResult } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';

/** Reads the text out of the bytes of one of a chat's files, page by page. Fails as the extract text action does. */
export function* askEventDocAiChatFileTextExtract(
  docId: string,
  chatId: string,
  fileId: string,
  mediaType: string,
): AskResponse<FileExtractTextResult> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  return yield* askFileExtractText(drive, eventDocAiChatFilePath(docId, chatId, fileId, EventDocAiChatFilePart.Original), mediaType, scope);
}
