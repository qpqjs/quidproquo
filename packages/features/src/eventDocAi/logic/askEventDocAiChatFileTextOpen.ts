import { askCatch, askFileExtractText, AskResponse } from '@qpqjs/core';

import { EventDocAiChatFileToolName } from '../models/EventDocAiChatFileToolName';
import type { EventDocAiChatFileTextOpened } from '../types/EventDocAiChatFileTextOpened';
import { askEventDocAiChatFileOpen } from './askEventDocAiChatFileOpen';
import { askEventDocAiChatFilePagesLoad } from './askEventDocAiChatFilePagesLoad';
import { eventDocAiChatFileLabel } from './eventDocAiChatFileLabel';
import { isEventDocAiChatFileWithPages } from './isEventDocAiChatFileWithPages';

const whyUnreadable = (errorType: string): string => {
  if (errorType === askFileExtractText.errorType.TooLarge) {
    return 'is too big, or has too many pages, to read';
  }

  if (errorType === askFileExtractText.errorType.Invalid) {
    return 'could not be read: it may be damaged, locked with a password, or not the kind of file its name says';
  }

  return 'could not be read';
};

/**
 * Opens a chat file for a tool that reads text: finds the file by the id the model sent and loads its pages, which
 * are read out of the file the first time and saved. A file that is not in the chat, is an image, or cannot be
 * read is answered as a sentence saying so, never as a failed tool call.
 */
export function* askEventDocAiChatFileTextOpen(docId: string, chatId: string, fileId: unknown): AskResponse<EventDocAiChatFileTextOpened> {
  const opened = yield* askEventDocAiChatFileOpen(docId, chatId, fileId);

  if ('refusal' in opened) {
    return opened;
  }

  const { file } = opened;

  if (!isEventDocAiChatFileWithPages(file.mediaType)) {
    return {
      refusal: `${eventDocAiChatFileLabel(file)} is an image, so it has no text to read. Look at it with \`${EventDocAiChatFileToolName.ViewImage}\`.`,
    };
  }

  const loaded = yield* askCatch(askEventDocAiChatFilePagesLoad(docId, chatId, file.fileId, file.mediaType));

  return loaded.success
    ? { file, text: loaded.result }
    : { refusal: `${eventDocAiChatFileLabel(file)} ${whyUnreadable(loaded.error.errorType)}. Tell the person, and do not guess at what it says.` };
}
