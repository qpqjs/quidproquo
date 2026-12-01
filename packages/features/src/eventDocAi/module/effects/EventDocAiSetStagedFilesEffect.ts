import type { Effect } from '@qpqjs/core';

import type { EventDocAiStagedFile } from '../../models';
import { EventDocAiEffect } from './EventDocAiEffect';

/** The files picked for the next message, replacing what was there. */
export type SetStagedFilesPayload = {
  files: EventDocAiStagedFile[];
};

/** Replaces the files picked for the next message. */
export type EventDocAiSetStagedFilesEffect = Effect<EventDocAiEffect.SetStagedFiles, SetStagedFilesPayload>;
