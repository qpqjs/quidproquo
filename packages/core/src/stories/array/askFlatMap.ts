import { AskResponse } from '../../types';
import { askMap } from './askMap';

export function* askFlatMap<T, R, TErrorType extends string = string>(
  items: T[],
  askCallback: (item: T, index: number, srcArray: T[]) => AskResponse<R[], TErrorType>,
): AskResponse<R[], TErrorType> {
  const results = yield* askMap(items, askCallback);

  return results.flat();
}
