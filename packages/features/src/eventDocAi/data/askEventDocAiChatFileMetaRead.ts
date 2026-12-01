import { askCatch, askConfigGetGlobal, askFileReadObjectJson, AskResponse, Nullable } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import type { EventDocAiChatFileMeta } from '../models';
import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';

/** The facts about one of a chat's files, or null when this chat has no file with that id. */
export function* askEventDocAiChatFileMetaRead(docId: string, chatId: string, fileId: string): AskResponse<Nullable<EventDocAiChatFileMeta>> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  const read = yield* askCatch(
    askFileReadObjectJson<EventDocAiChatFileMeta>(drive, eventDocAiChatFilePath(docId, chatId, fileId, EventDocAiChatFilePart.Meta), scope),
  );

  return read.success ? read.result : null;
}
