import { AiFileDrivePart, askConfigGetGlobal, AskResponse } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import type { EventDocAiAttachment } from '../models';
import { eventDocAiChatFilePagesCopyPath } from './eventDocAiChatFilePagesCopyPath';

/**
 * Where a copy of some pages of one of a chat's PDFs is, as a reference the AI processor reads when it hands the
 * pages to the model. It carries no bytes and no link.
 */
export function* askEventDocAiChatFilePagesCopyDrivePart(
  docId: string,
  chatId: string,
  file: EventDocAiAttachment,
  fromPage: number,
  toPage: number,
): AskResponse<AiFileDrivePart> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  return {
    type: 'file',
    drive,
    filepath: eventDocAiChatFilePagesCopyPath(docId, chatId, file.fileId, fromPage, toPage),
    scope,
    mediaType: 'application/pdf',
    filename: `${file.filename} pages ${fromPage}-${toPage}.pdf`,
  };
}
