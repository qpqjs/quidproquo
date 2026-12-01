import { askConfigGetGlobal, askFileGenerateTemporarySecureUrl, AskResponse } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_FILE_DOWNLOAD_URL_EXPIRY_MS } from '../constants/eventDocAiChatFileUrlExpiryMs';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';

/**
 * A short-lived link that downloads one of a chat's files under the name it was uploaded with. On the drive every
 * chat file is called original.bin, so the link carries the name. The caller has checked the file is part of the chat.
 */
export function* askEventDocAiChatFileDownloadUrl(docId: string, chatId: string, fileId: string, filename: string): AskResponse<string> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  return yield* askFileGenerateTemporarySecureUrl(
    drive,
    eventDocAiChatFilePath(docId, chatId, fileId, EventDocAiChatFilePart.Original),
    EVENT_DOC_AI_CHAT_FILE_DOWNLOAD_URL_EXPIRY_MS,
    scope,
    { downloadFilename: filename },
  );
}
