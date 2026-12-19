/**
 * The longest the fifo queue's consumer holds a message between reading the file and writing it
 * back. Each message waits a random 1 to this many milliseconds, so handlers that overlapped or ran
 * out of order would finish in a scrambled order and show up in the file.
 */
export const SMOKE_FIFO_QUEUE_MAX_WORK_MS = 100;
