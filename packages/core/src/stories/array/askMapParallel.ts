import { AskResponse } from '../../types';
import { askRunParallel } from '../system/askRunParallel';

export function* askMapParallel<T, R, TErrorType extends string = string>(
  items: T[],
  askCallback: (item: T, index: number, srcArray: T[]) => AskResponse<R, TErrorType>,
): AskResponse<R[], TErrorType> {
  const stories = items.map((item, index) => askCallback(item, index, items));

  return yield* askRunParallel(stories) as AskResponse<R[], TErrorType>;
}
