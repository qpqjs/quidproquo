import { AskResponse, askThrowError, ErrorTypeEnum } from '@qpqjs/core';

import { askEventDocAiChatFileExists } from '../data/askEventDocAiChatFileExists';
import { askEventDocAiChatFileMetaRead } from '../data/askEventDocAiChatFileMetaRead';
import type { EventDocAiAttachment, EventDocAiChatFileRef } from '../models';
import { isEventDocAiChatFileId } from './isEventDocAiChatFileId';

/**
 * The files named on a message being sent, as the attachments the message will carry. Only an id is taken from the
 * caller. Each id must be the shape of one, must have a record in this chat of this document, and must have had its
 * bytes uploaded; its name, kind and size come from that record. So a message can only ever carry a file that was
 * uploaded into the chat it is sent in.
 */
export function* askEventDocAiChatFilesAttach(docId: string, chatId: string, refs: EventDocAiChatFileRef[]): AskResponse<EventDocAiAttachment[]> {
  const attachments: EventDocAiAttachment[] = [];

  for (const ref of refs) {
    const fileId: unknown = ref?.fileId;

    if (!isEventDocAiChatFileId(fileId)) {
      return yield* askThrowError(ErrorTypeEnum.Invalid, 'An attachment has no valid file id.');
    }

    const meta = yield* askEventDocAiChatFileMetaRead(docId, chatId, fileId);
    const uploaded = meta ? yield* askEventDocAiChatFileExists(docId, chatId, fileId) : false;

    if (!meta || !uploaded) {
      return yield* askThrowError(ErrorTypeEnum.NotFound, `Attachment ${fileId} was not found in this chat. It may not have finished uploading.`);
    }

    attachments.push({
      fileId,
      filename: meta.filename,
      mediaType: meta.mediaType,
      size: meta.size,
      ...(meta.pageCount === undefined ? {} : { pageCount: meta.pageCount }),
    });
  }

  return attachments;
}
