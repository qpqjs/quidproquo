import type { UpdateStagedFilePayload } from '../effects/EventDocAiUpdateStagedFileEffect';
import type { EventDocAiState } from '../types/EventDocAiState';

/** Changes a picked file, as its upload finishes or fails. */
export const updateStagedFile = (state: EventDocAiState, { localId, changes }: UpdateStagedFilePayload): EventDocAiState => ({
  ...state,
  stagedFiles: state.stagedFiles.map((file) => (file.localId === localId ? { ...file, ...changes } : file)),
});
