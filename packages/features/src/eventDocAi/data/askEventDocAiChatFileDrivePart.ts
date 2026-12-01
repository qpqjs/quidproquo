import { AiFileDrivePart, askConfigGetGlobal, AskResponse } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import type { EventDocAiAttachment } from '../models';
import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';

/**
 * Where the bytes of one of a chat's files are, as a reference the AI processor reads when it hands the file to the
 * model. It carries no bytes and no link, so nothing of the file is written to a log or saved with the chat.
 */
export function* askEventDocAiChatFileDrivePart(docId: string, chatId: string, file: EventDocAiAttachment): AskResponse<AiFileDrivePart> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  return {
    type: 'file',
    drive,
    filepath: eventDocAiChatFilePath(docId, chatId, file.fileId, EventDocAiChatFilePart.Original),
    scope,
    mediaType: file.mediaType,
    filename: file.filename,
  };
}
