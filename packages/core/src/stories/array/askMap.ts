import { AskResponse } from '../../types';

export function* askMap<T, R, TErrorType extends string = string>(
  items: T[],
  askCallback: (item: T, index: number, srcArray: T[]) => AskResponse<R, TErrorType>,
): AskResponse<R[], TErrorType> {
  const mappedItems: R[] = [];

  let index = 0;
  for (const item of items) {
    mappedItems.push(yield* askCallback(item, index, items));
    index += 1;
  }

  return mappedItems;
}
