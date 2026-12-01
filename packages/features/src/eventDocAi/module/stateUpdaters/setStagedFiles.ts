import type { SetStagedFilesPayload } from '../effects/EventDocAiSetStagedFilesEffect';
import type { EventDocAiState } from '../types/EventDocAiState';

/** Replaces the files picked for the next message. */
export const setStagedFiles = (state: EventDocAiState, { files }: SetStagedFilesPayload): EventDocAiState => ({
  ...state,
  stagedFiles: files,
});
