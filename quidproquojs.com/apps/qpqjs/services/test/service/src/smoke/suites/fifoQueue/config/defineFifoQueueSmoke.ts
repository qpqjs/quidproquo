import { defineQueue, QPQConfig } from 'quidproquo';

import { SMOKE_FIFO_QUEUE } from '../constants/SMOKE_FIFO_QUEUE';
import { SMOKE_FIFO_QUEUE_BATCH_SIZE } from '../constants/SMOKE_FIFO_QUEUE_BATCH_SIZE';
import { SMOKE_FIFO_QUEUE_MESSAGE_TYPE } from '../constants/SMOKE_FIFO_QUEUE_MESSAGE_TYPE';
import { SMOKE_FIFO_QUEUE_RETRY_SECONDS } from '../constants/SMOKE_FIFO_QUEUE_RETRY_SECONDS';

/**
 * A FIFO queue whose consumer appends each message's number to a file. A batch smaller than the
 * test's run means the run spans several consumer invocations, so the order has to hold across
 * them as well as within one batch.
 */
export const defineFifoQueueSmoke = (): QPQConfig => [
  defineQueue(
    SMOKE_FIFO_QUEUE,
    {
      [SMOKE_FIFO_QUEUE_MESSAGE_TYPE]: {
        basePath: __dirname,
        relativePath: '../entry/queue/onSmokeFifoQueueMessage',
        functionName: 'onSmokeFifoQueueMessage',
      },
    },
    {
      isFifo: true,
      batchSize: SMOKE_FIFO_QUEUE_BATCH_SIZE,
      ttRetryInSeconds: SMOKE_FIFO_QUEUE_RETRY_SECONDS,
    },
  ),
];
