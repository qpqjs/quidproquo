import { QueueEvent, QueueMessage } from 'quidproquo';

/** What a fifo queue message carries: the run's log file and this message's place in the run. */
export type SmokeFifoQueuePayload = {
  logId: string;
  index: number;
};

/** A fifo queue message as its consumer receives it. */
export type SmokeFifoQueueEvent = QueueEvent<QueueMessage<SmokeFifoQueuePayload>>;
