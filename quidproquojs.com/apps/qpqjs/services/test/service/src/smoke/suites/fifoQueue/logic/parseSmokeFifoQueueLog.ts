/** The numbers in a fifo queue log file, one per line, in the order they were written. */
export const parseSmokeFifoQueueLog = (contents: string): string[] => contents.split('\n').filter((line) => line.length > 0);
