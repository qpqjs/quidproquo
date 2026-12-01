import type { AddStagedFilePayload } from '../effects/EventDocAiAddStagedFileEffect';
import type { EventDocAiState } from '../types/EventDocAiState';

/** Adds a file to those picked for the next message. */
export const addStagedFile = (state: EventDocAiState, { file }: AddStagedFilePayload): EventDocAiState => ({
  ...state,
  stagedFiles: [...state.stagedFiles, file],
});
