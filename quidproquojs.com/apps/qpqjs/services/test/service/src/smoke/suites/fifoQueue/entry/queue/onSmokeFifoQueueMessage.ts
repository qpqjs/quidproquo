import { AskResponse, QueueEventResponse } from 'quidproquo';

import { askSmokeFifoQueueLogAppend } from '../../logic/askSmokeFifoQueueLogAppend';
import { SmokeFifoQueueEvent } from '../../models/SmokeFifoQueueEvent';

/** The fifo queue's consumer: appends the message's number to its run's log file. */
export function* onSmokeFifoQueueMessage(event: SmokeFifoQueueEvent): AskResponse<QueueEventResponse> {
  const { logId, index } = event.message.payload;

  yield* askSmokeFifoQueueLogAppend(logId, index);

  return true;
}
