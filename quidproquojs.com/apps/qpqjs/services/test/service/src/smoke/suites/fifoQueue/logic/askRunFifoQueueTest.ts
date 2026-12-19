import { SMOKE_PROBE_DRIVE } from '@qpqjs/constants';
import { askFileDelete, askGuidNew, askPlatformDelay, askQueueSendMessages, AskResponse, QueueMessage } from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { SMOKE_FIFO_QUEUE } from '../constants/SMOKE_FIFO_QUEUE';
import { SMOKE_FIFO_QUEUE_MESSAGE_COUNT } from '../constants/SMOKE_FIFO_QUEUE_MESSAGE_COUNT';
import { SMOKE_FIFO_QUEUE_MESSAGE_TYPE } from '../constants/SMOKE_FIFO_QUEUE_MESSAGE_TYPE';
import { SmokeFifoQueuePayload } from '../models/SmokeFifoQueueEvent';
import { askSmokeFifoQueueLogRead } from './askSmokeFifoQueueLogRead';
import { findSmokeFifoQueueLogProblem } from './findSmokeFifoQueueLogProblem';
import { smokeFifoQueueLogPath } from './smokeFifoQueueLogPath';

const POLL_INTERVAL_MS = 2000;

/** Two minutes: a deployed run is ten invocations of a couple of seconds each, plus room for one retry. */
const POLL_ATTEMPTS = 60;

/**
 * Sends 0 to SMOKE_FIFO_QUEUE_MESSAGE_COUNT - 1 to the FIFO queue in one group, waits for the
 * consumer to append them all to the run's log file, and checks the file holds every number once
 * and in order. The group is the run's own log id, so runs that overlap do not hold each other up.
 */
export function* askRunFifoQueueTest(): AskResponse<void> {
  const logId = yield* askGuidNew();

  const messages = Array.from({ length: SMOKE_FIFO_QUEUE_MESSAGE_COUNT }, (_, index): QueueMessage<SmokeFifoQueuePayload> => ({
    type: SMOKE_FIFO_QUEUE_MESSAGE_TYPE,
    payload: { logId, index },
    groupId: logId,
  }));

  yield* askQueueSendMessages(SMOKE_FIFO_QUEUE, ...messages);

  let lines: string[] = [];
  for (let attempt = 0; attempt < POLL_ATTEMPTS && lines.length < SMOKE_FIFO_QUEUE_MESSAGE_COUNT; attempt += 1) {
    yield* askPlatformDelay(POLL_INTERVAL_MS);
    lines = yield* askSmokeFifoQueueLogRead(logId);
  }

  if (lines.length > 0) {
    yield* askFileDelete(SMOKE_PROBE_DRIVE, [smokeFifoQueueLogPath(logId)]);
  }

  const problem = findSmokeFifoQueueLogProblem(lines, SMOKE_FIFO_QUEUE_MESSAGE_COUNT);
  yield* askSmokeAssert(problem === null, `the fifo queue log was wrong: ${problem}`);
}
