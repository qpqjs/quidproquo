import { AskResponse } from '@qpqjs/core';

import { askEventDocAiRemoveStagedFile } from '../module/actionCreators/askEventDocAiRemoveStagedFile';

/** Takes a picked file off the message being written. What was uploaded stays in the chat's folder, unused. */
export function* askEventDocAiUnstageFile(localId: string): AskResponse<void> {
  yield* askEventDocAiRemoveStagedFile(localId);
}
