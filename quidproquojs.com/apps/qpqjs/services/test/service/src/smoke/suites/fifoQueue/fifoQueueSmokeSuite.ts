import { SmokeSuite } from '../../harness/types/SmokeSuite';
import { defineFifoQueueSmoke } from './config/defineFifoQueueSmoke';
import { askRunFifoQueueTest } from './logic/askRunFifoQueueTest';

/** Send a numbered run of messages to a FIFO queue and check its consumer appended them to a file in order. */
export const fifoQueueSmokeSuite: SmokeSuite = {
  defineConfig: defineFifoQueueSmoke,
  tests: [{ name: 'fifoQueue', askRun: askRunFifoQueueTest }],
};
