import { SMOKE_FIFO_QUEUE_LOG_FOLDER } from '../constants/SMOKE_FIFO_QUEUE_LOG_FOLDER';

/** Where one fifo queue test run's log file lives on the probe drive. */
export const smokeFifoQueueLogPath = (logId: string): string => `${SMOKE_FIFO_QUEUE_LOG_FOLDER}/${logId}.txt`;
