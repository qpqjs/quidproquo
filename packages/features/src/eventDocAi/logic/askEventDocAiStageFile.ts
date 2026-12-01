import { askCatch, askGuidNew, AskResponse, askStateRead } from '@qpqjs/core';

import { EventDocAiStagedFileStatus } from '../models/EventDocAiStagedFileStatus';
import { askEventDocAiAddStagedFile } from '../module/actionCreators/askEventDocAiAddStagedFile';
import { askEventDocAiUpdateStagedFile } from '../module/actionCreators/askEventDocAiUpdateStagedFile';
import { eventDocAiChatFileMediaType } from '../module/logic/eventDocAiChatFileMediaType';
import { getEventDocAiChatFileProblem } from '../module/logic/getEventDocAiChatFileProblem';
import type { EventDocAiState } from '../module/types/EventDocAiState';
import { askEventDocAiChatFilePut } from '../transport/askEventDocAiChatFilePut';
import { askEventDocAiChatFileUploadRequest } from '../transport/askEventDocAiChatFileUploadRequest';
import { askEventDocAiNewChat } from './askEventDocAiNewChat';

// One story so a single askCatch covers asking for the place and putting the bytes there.
function* askEventDocAiUploadFile(chatId: string, file: File, mediaType: string): AskResponse<string> {
  const { fileId, uploadUrl } = yield* askEventDocAiChatFileUploadRequest({ chatId, filename: file.name, mediaType, size: file.size });

  yield* askEventDocAiChatFilePut(uploadUrl, file, mediaType);

  return fileId;
}

/**
 * Adds a file the person picked to the message they are writing, and uploads it into the chat straight away. With
 * no chat open, picking the first file makes one. The file shows as uploading, then as ready, or as refused with
 * the reason; a refused file stays in the list until it is removed, and is left out of the message.
 */
export function* askEventDocAiStageFile(file: File): AskResponse<void> {
  const localId = yield* askGuidNew();
  const mediaType = eventDocAiChatFileMediaType(file.name, file.type);
  const staged = { localId, fileId: null, filename: file.name, mediaType, size: file.size };
  const problem = getEventDocAiChatFileProblem(file.name, mediaType, file.size);

  // A file that can never be taken is refused before a chat is made for it.
  if (problem) {
    yield* askEventDocAiAddStagedFile({ ...staged, status: EventDocAiStagedFileStatus.Refused, error: problem });
    return;
  }

  const { activeChatId } = yield* askStateRead<EventDocAiState>();
  const chatId = activeChatId ?? (yield* askEventDocAiNewChat())?.chatId;

  // Making the chat failed, and that story has already shown why.
  if (!chatId) {
    return;
  }

  yield* askEventDocAiAddStagedFile({ ...staged, status: EventDocAiStagedFileStatus.Uploading, error: null });

  const uploaded = yield* askCatch(askEventDocAiUploadFile(chatId, file, mediaType));

  // If another chat was opened meanwhile the file is no longer staged, and this changes nothing.
  yield* askEventDocAiUpdateStagedFile(
    localId,
    uploaded.success
      ? { fileId: uploaded.result, status: EventDocAiStagedFileStatus.Ready }
      : { status: EventDocAiStagedFileStatus.Refused, error: uploaded.error.errorText },
  );
}
