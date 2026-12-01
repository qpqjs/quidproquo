import { askDateNow, askGuidNew, AskResponse, askThrowError, ErrorTypeEnum } from '@qpqjs/core';

import { askEventDocResolveActor } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_FILE_LIMITS } from '../constants/eventDocAiChatFileLimits';
import { askEventDocAiChatFileMetaWrite } from '../data/askEventDocAiChatFileMetaWrite';
import { askEventDocAiChatFileUploadUrl } from '../data/askEventDocAiChatFileUploadUrl';
import { askEventDocAiChatGet } from '../data/askEventDocAiChatGet';
import type { EventDocAiChatFileUploadPayload, EventDocAiChatFileUploadResult } from '../models';

// The last part of a name, in case a whole path was sent, cut to a length a list can show.
const cleanFilename = (filename: string): string =>
  (filename.split(/[\\/]/).pop() ?? '').trim().slice(0, EVENT_DOC_AI_CHAT_FILE_LIMITS.maxFilenameLength);

/**
 * Gives a file a place in a chat and a link to upload it to. The file is one of the chat's own: it goes in the
 * chat's folder on the chat blobs drive, never among the document's assets. What the uploader said about it is
 * saved beside it as its meta, and that record, not anything sent later, is what the chat goes by.
 *
 * A file is refused before any link is made when the chat does not exist on this document, when it is a kind the
 * chat's tools cannot read, or when it is too big. Nothing checks here that the bytes later uploaded are what was
 * described: a tool that reads the file finds out then.
 */
export function* askEventDocAiChatFileStage(docId: string, payload: EventDocAiChatFileUploadPayload): AskResponse<EventDocAiChatFileUploadResult> {
  const filename = typeof payload.filename === 'string' ? cleanFilename(payload.filename) : '';
  const mediaType = typeof payload.mediaType === 'string' ? payload.mediaType.trim().toLowerCase() : '';

  if (!filename) {
    return yield* askThrowError(ErrorTypeEnum.Invalid, 'A file needs a name.');
  }

  if (!EVENT_DOC_AI_CHAT_FILE_LIMITS.mediaTypes.includes(mediaType)) {
    return yield* askThrowError(ErrorTypeEnum.Invalid, `${filename} cannot be added to a chat. PDFs, text files and images can.`);
  }

  if (typeof payload.size !== 'number' || !Number.isFinite(payload.size) || payload.size <= 0) {
    return yield* askThrowError(ErrorTypeEnum.Invalid, `${filename} is empty.`);
  }

  if (payload.size > EVENT_DOC_AI_CHAT_FILE_LIMITS.maxBytes) {
    return yield* askThrowError(
      ErrorTypeEnum.Invalid,
      `${filename} is too big. A file can be up to ${Math.floor(EVENT_DOC_AI_CHAT_FILE_LIMITS.maxBytes / (1024 * 1024))} MB.`,
    );
  }

  const chat = yield* askEventDocAiChatGet(docId, payload.chatId);

  if (!chat) {
    return yield* askThrowError(ErrorTypeEnum.NotFound, 'No such chat.');
  }

  const actor = yield* askEventDocResolveActor();
  const fileId = yield* askGuidNew();
  const uploadedAt = yield* askDateNow();

  yield* askEventDocAiChatFileMetaWrite(docId, payload.chatId, {
    fileId,
    filename,
    mediaType,
    size: payload.size,
    uploadedBy: actor.userId,
    uploadedAt,
  });

  const uploadUrl = yield* askEventDocAiChatFileUploadUrl(docId, payload.chatId, fileId, mediaType);

  return { fileId, uploadUrl };
}
