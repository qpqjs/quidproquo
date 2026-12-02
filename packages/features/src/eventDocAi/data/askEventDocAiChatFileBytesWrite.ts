import { askConfigGetGlobal, askFileWriteBinaryContents, AskResponse } from '@qpqjs/core';

import { askEventDocResolveScope } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL } from '../constants/eventDocAiGlobalNames';
import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';

/** Writes the bytes of one of a chat's files to where an upload would have put them, under the media type given. */
export function* askEventDocAiChatFileBytesWrite(
  docId: string,
  chatId: string,
  fileId: string,
  base64Data: string,
  mediaType: string,
): AskResponse<void> {
  const drive = yield* askConfigGetGlobal<string>(EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL);
  const scope = yield* askEventDocResolveScope();

  yield* askFileWriteBinaryContents(
    drive,
    eventDocAiChatFilePath(docId, chatId, fileId, EventDocAiChatFilePart.Original),
    { base64Data, filename: EventDocAiChatFilePart.Original, mimetype: mediaType },
    undefined,
    scope,
  );
}
