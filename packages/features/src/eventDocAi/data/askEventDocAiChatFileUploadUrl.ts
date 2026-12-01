import { askConfigGetGlobal, askFileGenerateTemporaryUploadSecureUrl, AskResponse } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_FILE_UPLOAD_URL_EXPIRY_MS } from '../constants/eventDocAiChatFileUrlExpiryMs';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';

/** A short-lived link to upload the bytes of one of a chat's files. The media type is part of the link, so the upload must send the same one. */
export function* askEventDocAiChatFileUploadUrl(docId: string, chatId: string, fileId: string, mediaType: string): AskResponse<string> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  return yield* askFileGenerateTemporaryUploadSecureUrl(
    drive,
    eventDocAiChatFilePath(docId, chatId, fileId, EventDocAiChatFilePart.Original),
    EVENT_DOC_AI_CHAT_FILE_UPLOAD_URL_EXPIRY_MS,
    { contentType: mediaType },
    scope,
  );
}
