import { askCatch, AskResponse, askThrowError, ErrorTypeEnum } from '@qpqjs/core';

import { askEventDocAiChatFileExists } from '../data/askEventDocAiChatFileExists';
import { askEventDocAiChatFileMetaRead } from '../data/askEventDocAiChatFileMetaRead';
import type { EventDocAiAttachment, EventDocAiChatFileRef } from '../models';
import { askEventDocAiChatFilePagesLoad } from './askEventDocAiChatFilePagesLoad';
import { isEventDocAiChatFileId } from './isEventDocAiChatFileId';
import { isEventDocAiChatFileWithPages } from './isEventDocAiChatFileWithPages';

/**
 * The files named on a message being sent, as the attachments the message will carry. Only an id is taken from the
 * caller. Each id must be the shape of one, must have a record in this chat of this document, and must have had its
 * bytes uploaded; its name, kind and size come from that record, and its page count from reading its text. So a message can only ever carry a file that was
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

    // The text is read out now, so the message can say how many pages the file has. A file whose text cannot be
    // read is still attached, without a page count: the model is told why when it tries to read it.
    const pages = isEventDocAiChatFileWithPages(meta.mediaType)
      ? yield* askCatch(askEventDocAiChatFilePagesLoad(docId, chatId, fileId, meta.mediaType))
      : undefined;

    attachments.push({
      fileId,
      filename: meta.filename,
      mediaType: meta.mediaType,
      size: meta.size,
      ...(pages?.success ? { pageCount: pages.result.pageCount } : {}),
    });
  }

  return attachments;
}
