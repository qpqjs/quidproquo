import { EventDocAiStagedFileStatus } from '../../models/EventDocAiStagedFileStatus';
import type { EventDocAiState } from '../types/EventDocAiState';

/** Whether a picked file is still uploading. A message cannot be sent until none is. */
export const selectEventDocAiIsStagingFiles = (state: EventDocAiState): boolean =>
  state.stagedFiles.some((file) => file.status === EventDocAiStagedFileStatus.Uploading);
