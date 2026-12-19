import { SMOKE_PROBE_DRIVE } from '@qpqjs/constants';
import { askFileWriteTextContents, askMathRandomNumber, askPlatformDelay, AskResponse } from 'quidproquo';

import { SMOKE_FIFO_QUEUE_MAX_WORK_MS } from '../constants/SMOKE_FIFO_QUEUE_MAX_WORK_MS';
import { askSmokeFifoQueueLogRead } from './askSmokeFifoQueueLogRead';
import { smokeFifoQueueLogPath } from './smokeFifoQueueLogPath';

/**
 * Appends `index` to the run's log file by reading it, waiting a random 1 to
 * SMOKE_FIFO_QUEUE_MAX_WORK_MS milliseconds and writing it back. The file is not locked, so two
 * handlers overlapping would lose a line and handlers running out of order would write the numbers
 * out of order. A redelivered message whose number is already last is skipped, since FIFO delivery
 * is at least once.
 */
export function* askSmokeFifoQueueLogAppend(logId: string, index: number): AskResponse<void> {
  const lines = yield* askSmokeFifoQueueLogRead(logId);
  const line = `${index}`;

  if (lines[lines.length - 1] === line) {
    return;
  }

  const random = yield* askMathRandomNumber();
  yield* askPlatformDelay(1 + Math.floor(random * SMOKE_FIFO_QUEUE_MAX_WORK_MS));

  yield* askFileWriteTextContents(SMOKE_PROBE_DRIVE, smokeFifoQueueLogPath(logId), [...lines, line].join('\n'));
}
