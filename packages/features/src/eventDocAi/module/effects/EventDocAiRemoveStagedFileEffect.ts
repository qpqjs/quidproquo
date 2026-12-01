import type { Effect } from '@qpqjs/core';

import { EventDocAiEffect } from './EventDocAiEffect';

/** Which picked file to take away. */
export type RemoveStagedFilePayload = {
  localId: string;
};

/** Takes a file out of those picked for the next message. */
export type EventDocAiRemoveStagedFileEffect = Effect<EventDocAiEffect.RemoveStagedFile, RemoveStagedFilePayload>;
