import type { Effect } from '@qpqjs/core';

import type { EventDocAiStagedFile } from '../../models';
import { EventDocAiEffect } from './EventDocAiEffect';

/** A file to add to those picked for the next message. */
export type AddStagedFilePayload = {
  file: EventDocAiStagedFile;
};

/** Adds a file to those picked for the next message. */
export type EventDocAiAddStagedFileEffect = Effect<EventDocAiEffect.AddStagedFile, AddStagedFilePayload>;
