import { AskResponse, ErrorTypeEnum } from '../../types';
import { askMapParallelBatch } from './askMapParallelBatch';

export function* askFlatMapParallelBatch<T, R, TErrorType extends string = string>(
  items: T[],
  numBatch: number,
  askCallback: (item: T, index: number, srcArray: T[]) => AskResponse<R[], TErrorType>,
  delayAfterEachBatchMs = 0,
): AskResponse<R[], TErrorType | ErrorTypeEnum.Invalid> {
  const results = yield* askMapParallelBatch(items, numBatch, askCallback, delayAfterEachBatchMs);

  return results.flat();
}
