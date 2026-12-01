import { askConfigGetGlobal, askFileCopyPdfPages, AskResponse, FileCopyPdfPagesResult } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePagesCopyPath } from './eventDocAiChatFilePagesCopyPath';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';

/** Copies some pages of one of a chat's PDFs into a PDF of their own, kept beside the file. Fails as the copy action does. */
export function* askEventDocAiChatFilePagesCopyMake(
  docId: string,
  chatId: string,
  fileId: string,
  fromPage: number,
  toPage: number,
): AskResponse<FileCopyPdfPagesResult> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  return yield* askFileCopyPdfPages(
    drive,
    eventDocAiChatFilePath(docId, chatId, fileId, EventDocAiChatFilePart.Original),
    eventDocAiChatFilePagesCopyPath(docId, chatId, fileId, fromPage, toPage),
    fromPage,
    toPage,
    scope,
  );
}
