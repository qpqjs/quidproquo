import { AskResponse, askStateDispatchEffect } from '@qpqjs/core';

import type { EventDocAiStagedFile } from '../../models';
import { EventDocAiEffect } from '../effects/EventDocAiEffect';
import type { EventDocAiSetStagedFilesEffect } from '../effects/EventDocAiSetStagedFilesEffect';

/** Replaces the files picked for the next message. */
export function* askEventDocAiSetStagedFiles(files: EventDocAiStagedFile[]): AskResponse<void> {
  yield* askStateDispatchEffect<EventDocAiSetStagedFilesEffect>(EventDocAiEffect.SetStagedFiles, { files });
}
