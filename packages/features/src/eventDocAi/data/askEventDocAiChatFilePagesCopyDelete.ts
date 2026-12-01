import { askConfigGetGlobal, askFileDelete, AskResponse } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import { eventDocAiChatFilePagesCopyPath } from './eventDocAiChatFilePagesCopyPath';

/** Removes a copy of some pages of one of a chat's PDFs, for one that turned out too big to be of use. */
export function* askEventDocAiChatFilePagesCopyDelete(
  docId: string,
  chatId: string,
  fileId: string,
  fromPage: number,
  toPage: number,
): AskResponse<void> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  yield* askFileDelete(drive, [eventDocAiChatFilePagesCopyPath(docId, chatId, fileId, fromPage, toPage)], scope);
}
