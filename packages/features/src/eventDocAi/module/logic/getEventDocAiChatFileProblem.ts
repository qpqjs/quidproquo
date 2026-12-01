import type { Nullable } from '@qpqjs/core';

import { EVENT_DOC_AI_CHAT_FILE_LIMITS } from '../../constants/eventDocAiChatFileLimits';

/**
 * Why a file may not be added to a chat, as a sentence for the person, or null when it may. The browser asks before
 * it uploads anything and the server asks again before it gives a place to upload to, so both say the same thing.
 */
export const getEventDocAiChatFileProblem = (filename: string, mediaType: string, size: unknown): Nullable<string> => {
  if (!filename) {
    return 'A file needs a name.';
  }

  if (!EVENT_DOC_AI_CHAT_FILE_LIMITS.mediaTypes.includes(mediaType)) {
    return `${filename} cannot be added to a chat. PDFs, text files and images can.`;
  }

  if (typeof size !== 'number' || !Number.isFinite(size) || size <= 0) {
    return `${filename} is empty.`;
  }

  if (size > EVENT_DOC_AI_CHAT_FILE_LIMITS.maxBytes) {
    return `${filename} is too big. A file can be up to ${Math.floor(EVENT_DOC_AI_CHAT_FILE_LIMITS.maxBytes / (1024 * 1024))} MB.`;
  }

  return null;
};
