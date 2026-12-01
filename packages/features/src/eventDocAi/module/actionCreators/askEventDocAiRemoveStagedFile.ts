import { AskResponse, askStateDispatchEffect } from '@qpqjs/core';

import { EventDocAiEffect } from '../effects/EventDocAiEffect';
import type { EventDocAiRemoveStagedFileEffect } from '../effects/EventDocAiRemoveStagedFileEffect';

/** Takes a file out of those picked for the next message. */
export function* askEventDocAiRemoveStagedFile(localId: string): AskResponse<void> {
  yield* askStateDispatchEffect<EventDocAiRemoveStagedFileEffect>(EventDocAiEffect.RemoveStagedFile, { localId });
}
