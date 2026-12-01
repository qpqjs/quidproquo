import { askConfigGetGlobal, askFileExists, AskResponse } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import { eventDocAiChatFilePagesCopyPath } from './eventDocAiChatFilePagesCopyPath';

/** Whether a copy of those pages of one of a chat's PDFs has already been made. */
export function* askEventDocAiChatFilePagesCopyExists(
  docId: string,
  chatId: string,
  fileId: string,
  fromPage: number,
  toPage: number,
): AskResponse<boolean> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  return yield* askFileExists(drive, eventDocAiChatFilePagesCopyPath(docId, chatId, fileId, fromPage, toPage), scope);
}
