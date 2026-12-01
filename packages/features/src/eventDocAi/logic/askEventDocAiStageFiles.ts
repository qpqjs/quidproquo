import { AskResponse } from '@qpqjs/core';

import { askEventDocAiStageFile } from './askEventDocAiStageFile';

/**
 * Adds several picked files to the message being written, one after another. One at a time on purpose: with no chat
 * open, the first file makes the chat and the rest go into it, where staging them all at once would make a chat each.
 */
export function* askEventDocAiStageFiles(files: File[]): AskResponse<void> {
  for (const file of files) {
    yield* askEventDocAiStageFile(file);
  }
}
