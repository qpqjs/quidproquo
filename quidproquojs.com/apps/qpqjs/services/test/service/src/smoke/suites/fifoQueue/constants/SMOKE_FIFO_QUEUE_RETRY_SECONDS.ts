/**
 * How long a failed fifo queue message waits before its next try, which is also the consumer's
 * time limit. A batch takes a couple of seconds, and a failure holds up the whole group, so it is
 * kept short enough for a retried run to still finish inside the test's wait.
 */
export const SMOKE_FIFO_QUEUE_RETRY_SECONDS = 30;
