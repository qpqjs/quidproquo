import { useInsertionEffect, useRef } from 'react';

import { AnyFn } from './types/AnyFn';
import { HandlerKeys } from './types/HandlerKeys';

/**
 * Returns a shallow copy of `handlers` in which the listed function properties (every function
 * property when `handlerNames` is left out) are swapped for wrappers that keep the same identity
 * across renders and always call the latest version.
 *
 * Keys may come and go: each gets its own wrapper on first use, dropped once the key stops
 * holding a function. A wrapper whose key has gone does nothing and returns undefined.
 *
 * Only call the wrappers from event handlers, effects, timers and subscriptions, never during
 * render, so do not pass render-time functions (render props, `getLabel`) through this hook.
 * A layout effect's cleanup sees the previous render's handler. The returned object is new on
 * every render; only the functions inside it are stable.
 *
 * @example
 * const { onClick, onArchive } = useEventHandlers({
 *   onClick: () => select(itemId),
 *   onArchive: () => archive(itemId),
 * });
 *
 * @example
 * const rowHandlers = useEventHandlers(Object.fromEntries(items.map((item) => [item.id, () => select(item.id)])));
 */
export function useEventHandlers<TProps extends object, TKey extends HandlerKeys<TProps> = HandlerKeys<TProps>>(
  handlers: TProps,
  handlerNames?: readonly TKey[],
): TProps {
  const latestHandlers = useRef(handlers);
  const stableFns = useRef<Partial<Record<keyof TProps, AnyFn>>>({});

  // An insertion effect, so the ref is current before any child's layout or passive effect runs
  // (child effects run before the parent's). Only refs are touched here.
  useInsertionEffect(() => {
    latestHandlers.current = handlers;

    for (const key of Object.keys(stableFns.current) as (keyof TProps)[]) {
      if (typeof handlers[key] !== 'function') {
        delete stableFns.current[key];
      }
    }
  });

  const keys: readonly (keyof TProps)[] = handlerNames ?? (Object.keys(handlers) as (keyof TProps)[]);
  const result = { ...handlers };

  for (const key of keys) {
    // Non-functions (undefined included) are left alone so `if (onClick)` checks still work
    if (typeof handlers[key] !== 'function') {
      continue;
    }

    const stableFn = (stableFns.current[key] ??= (...args: unknown[]) => {
      // Read into a local first so the handler is not called with the handlers object as `this`
      const latest = latestHandlers.current[key];
      return typeof latest === 'function' ? latest(...args) : undefined;
    });

    result[key] = stableFn as TProps[typeof key];
  }

  return result;
}
