import type { EventDocAiStagedFile } from '../../models';
import type { EventDocAiState } from '../types/EventDocAiState';

/** The files picked for the next message, in the order they were picked. */
export const selectEventDocAiStagedFiles = (state: EventDocAiState): EventDocAiStagedFile[] => state.stagedFiles;
