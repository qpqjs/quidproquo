import type { Nullable } from '@qpqjs/core';

import type { EventDocAiStagedFileStatus } from './EventDocAiStagedFileStatus';

/** A file the person has picked for the message they are writing. It is uploaded into the chat as soon as it is picked. */
export type EventDocAiStagedFile = {
  // Made in the browser, so the file can be shown and removed before the server has given it an id.
  localId: string;
  // The chat file's id, once the server has given it a place.
  fileId: Nullable<string>;
  filename: string;
  mediaType: string;
  // In bytes.
  size: number;
  status: EventDocAiStagedFileStatus;
  // Why the file was refused or its upload failed, as a sentence for the person.
  error: Nullable<string>;
};
