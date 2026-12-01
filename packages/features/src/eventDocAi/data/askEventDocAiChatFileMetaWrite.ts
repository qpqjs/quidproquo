import { askConfigGetGlobal, askFileWriteObjectJson, AskResponse } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import type { EventDocAiChatFileMeta } from '../models';
import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';

/** Saves the facts about one of a chat's files beside where the file is kept. */
export function* askEventDocAiChatFileMetaWrite(docId: string, chatId: string, meta: EventDocAiChatFileMeta): AskResponse<void> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  yield* askFileWriteObjectJson<EventDocAiChatFileMeta>(
    drive,
    eventDocAiChatFilePath(docId, chatId, meta.fileId, EventDocAiChatFilePart.Meta),
    meta,
    undefined,
    scope,
  );
}
