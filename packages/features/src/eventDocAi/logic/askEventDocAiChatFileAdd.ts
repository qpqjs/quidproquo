import { askCatch, askDateNow, askGuidNew, AskResponse, askThrowError, ErrorTypeEnum } from '@qpqjs/core';

import { askEventDocAiChatFileBytesWrite } from '../data/askEventDocAiChatFileBytesWrite';
import { askEventDocAiChatFileMetaWrite } from '../data/askEventDocAiChatFileMetaWrite';
import type { EventDocAiAttachment, EventDocAiChatFileAddInput } from '../models';
import { getEventDocAiChatFileProblem } from '../module/logic/getEventDocAiChatFileProblem';
import { askEventDocAiChatFilePagesLoad } from './askEventDocAiChatFilePagesLoad';
import { askEventDocAiChatFileResolve } from './askEventDocAiChatFileResolve';
import { askEventDocAiChatMessagesAppend } from './askEventDocAiChatMessagesAppend';
import { base64ByteLength } from './base64ByteLength';
import { isEventDocAiChatFileId } from './isEventDocAiChatFileId';
import { isEventDocAiChatFileWithPages } from './isEventDocAiChatFileWithPages';

/**
 * Adds a file to a chat from the server, for a tool that fetches one on the assistant's behalf. The file becomes
 * one of the chat's own, exactly as an uploaded one is: its bytes and meta in the chat's folder, its text read out
 * for a page count, and a file row on the chat, so the assistant's file tools find it by the id answered here and
 * the person sees it in the conversation and can download it. The row is the assistant's, since no message of the
 * person's carries the file.
 *
 * The same kinds and sizes are taken as for an upload, and anything else is refused as Invalid before anything is
 * written. A caller that names the id gets the file already there when that id was added to this chat before, so
 * fetching the same thing twice makes one file. The caller has checked the chat is one the turn may write to: the
 * document and chat must come from the turn's own context, never from a model.
 */
export function* askEventDocAiChatFileAdd(docId: string, chatId: string, input: EventDocAiChatFileAddInput): AskResponse<EventDocAiAttachment> {
  const filename = input.filename.trim();
  const mediaType = input.mediaType.trim().toLowerCase();
  const size = base64ByteLength(input.base64Data);
  const problem = getEventDocAiChatFileProblem(filename, mediaType, size);

  if (problem) {
    return yield* askThrowError(ErrorTypeEnum.Invalid, problem);
  }

  if (input.fileId !== undefined) {
    if (!isEventDocAiChatFileId(input.fileId)) {
      return yield* askThrowError(ErrorTypeEnum.Invalid, 'A chat file id is letters, digits and hyphens.');
    }

    const existing = yield* askCatch(askEventDocAiChatFileResolve(docId, chatId, input.fileId));

    if (existing.success) {
      return existing.result;
    }
  }

  const fileId = input.fileId ?? (yield* askGuidNew());
  const uploadedAt = yield* askDateNow();

  yield* askEventDocAiChatFileBytesWrite(docId, chatId, fileId, input.base64Data, mediaType);
  yield* askEventDocAiChatFileMetaWrite(docId, chatId, { fileId, filename, mediaType, size, uploadedBy: input.addedBy, uploadedAt });

  // As on a send: the text is read out now for the page count, and a file whose text cannot be read is still added.
  const pages = isEventDocAiChatFileWithPages(mediaType)
    ? yield* askCatch(askEventDocAiChatFilePagesLoad(docId, chatId, fileId, mediaType))
    : undefined;
  const attachment: EventDocAiAttachment = { fileId, filename, mediaType, size, ...(pages?.success ? { pageCount: pages.result.pageCount } : {}) };

  yield* askEventDocAiChatMessagesAppend(docId, chatId, [{ role: 'assistant', segments: [{ type: 'file', attachment }] }]);

  return attachment;
}
