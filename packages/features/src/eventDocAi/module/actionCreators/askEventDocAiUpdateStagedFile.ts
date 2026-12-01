import { AskResponse, askStateDispatchEffect } from '@qpqjs/core';

import type { EventDocAiStagedFile } from '../../models';
import { EventDocAiEffect } from '../effects/EventDocAiEffect';
import type { EventDocAiUpdateStagedFileEffect } from '../effects/EventDocAiUpdateStagedFileEffect';

/** Changes a picked file, as its upload finishes or fails. */
export function* askEventDocAiUpdateStagedFile(localId: string, changes: Partial<EventDocAiStagedFile>): AskResponse<void> {
  yield* askStateDispatchEffect<EventDocAiUpdateStagedFileEffect>(EventDocAiEffect.UpdateStagedFile, { localId, changes });
}
