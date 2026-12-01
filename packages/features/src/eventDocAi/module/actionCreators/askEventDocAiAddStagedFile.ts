import { AskResponse, askStateDispatchEffect } from '@qpqjs/core';

import type { EventDocAiStagedFile } from '../../models';
import type { EventDocAiAddStagedFileEffect } from '../effects/EventDocAiAddStagedFileEffect';
import { EventDocAiEffect } from '../effects/EventDocAiEffect';

/** Adds a file to those picked for the next message. */
export function* askEventDocAiAddStagedFile(file: EventDocAiStagedFile): AskResponse<void> {
  yield* askStateDispatchEffect<EventDocAiAddStagedFileEffect>(EventDocAiEffect.AddStagedFile, { file });
}
