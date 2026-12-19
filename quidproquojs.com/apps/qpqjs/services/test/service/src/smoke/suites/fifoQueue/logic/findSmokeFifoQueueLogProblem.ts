import { Nullable } from 'quidproquo';

/**
 * What is wrong with a finished fifo queue log, or null when it holds exactly 0 to
 * `expectedCount - 1` in order. Names the first line out of place so a failure says where the
 * order broke.
 */
export const findSmokeFifoQueueLogProblem = (lines: string[], expectedCount: number): Nullable<string> => {
  const firstWrong = lines.findIndex((line, position) => line !== `${position}`);
  if (firstWrong >= 0) {
    const around = lines.slice(Math.max(0, firstWrong - 2), firstWrong + 3).join(', ');

    return `line ${firstWrong} was [${lines[firstWrong]}], expected [${firstWrong}] (around it: ${around})`;
  }

  if (lines.length !== expectedCount) {
    return `${lines.length} of ${expectedCount} writes arrived, all in order`;
  }

  return null;
};
