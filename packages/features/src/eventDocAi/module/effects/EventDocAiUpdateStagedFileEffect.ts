import type { Effect } from '@qpqjs/core';

import type { EventDocAiStagedFile } from '../../models';
import { EventDocAiEffect } from './EventDocAiEffect';

/** Changes to make to one picked file. */
export type UpdateStagedFilePayload = {
  localId: string;
  // The fields to change. A file no longer staged is left alone.
  changes: Partial<EventDocAiStagedFile>;
};

/** Changes a picked file, as its upload finishes or fails. */
export type EventDocAiUpdateStagedFileEffect = Effect<EventDocAiEffect.UpdateStagedFile, UpdateStagedFilePayload>;
