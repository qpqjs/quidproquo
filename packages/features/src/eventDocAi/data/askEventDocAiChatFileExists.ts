import { askConfigGetGlobal, askFileExists, AskResponse } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';

/** Whether the bytes of one of a chat's files have arrived: an upload can be asked for and never made. */
export function* askEventDocAiChatFileExists(docId: string, chatId: string, fileId: string): AskResponse<boolean> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  return yield* askFileExists(drive, eventDocAiChatFilePath(docId, chatId, fileId, EventDocAiChatFilePart.Original), scope);
}
