import type { RemoveStagedFilePayload } from '../effects/EventDocAiRemoveStagedFileEffect';
import type { EventDocAiState } from '../types/EventDocAiState';

/** Takes a file out of those picked for the next message. */
export const removeStagedFile = (state: EventDocAiState, { localId }: RemoveStagedFilePayload): EventDocAiState => ({
  ...state,
  stagedFiles: state.stagedFiles.filter((file) => file.localId !== localId),
});
