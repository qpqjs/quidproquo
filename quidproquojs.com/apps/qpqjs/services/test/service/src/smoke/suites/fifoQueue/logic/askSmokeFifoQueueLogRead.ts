import { SMOKE_PROBE_DRIVE } from '@qpqjs/constants';
import { askFileExists, askFileReadTextContents, AskResponse } from 'quidproquo';

import { parseSmokeFifoQueueLog } from './parseSmokeFifoQueueLog';
import { smokeFifoQueueLogPath } from './smokeFifoQueueLogPath';

/** The lines of a fifo queue run's log file, or none when nothing has been written yet. */
export function* askSmokeFifoQueueLogRead(logId: string): AskResponse<string[]> {
  const filepath = smokeFifoQueueLogPath(logId);

  const exists = yield* askFileExists(SMOKE_PROBE_DRIVE, filepath);
  if (!exists) {
    return [];
  }

  return parseSmokeFifoQueueLog(yield* askFileReadTextContents(SMOKE_PROBE_DRIVE, filepath));
}
