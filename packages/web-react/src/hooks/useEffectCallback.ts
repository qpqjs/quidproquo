import { DependencyList } from 'react';

import { AnyFn } from './types/AnyFn';
import { useEventHandler } from './useEventHandler';

/**
 * `useEventHandler` under its older name: `deps` is passed on as its `updateWhen` option.
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
export function useEffectCallback<T extends Function>(callback: T, deps?: DependencyList): T {
  return useEventHandler(callback as unknown as AnyFn, deps ? { updateWhen: deps } : undefined) as unknown as T;
}
