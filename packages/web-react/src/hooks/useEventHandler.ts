import { DependencyList, useCallback, useInsertionEffect, useRef, useState } from 'react';

import { AnyFn } from './types/AnyFn';
import { EventHandlerOptions } from './types/EventHandlerOptions';

type PinnedCallback<TCallback> = {
  callback: TCallback;
  updateWhen: DependencyList;
};

/**
 * True when the two lists differ in length or in any value.
 */
const hasListChanged = (previous: DependencyList, next: DependencyList): boolean =>
  previous.length !== next.length || previous.some((value, index) => !Object.is(value, next[index]));

/**
 * Returns a callback whose identity never changes and which always calls the latest `callback`,
 * so it can be passed to memoised children without re-rendering them.
 *
 * With `updateWhen`, the callback is only replaced when one of the listed values changes, so
 * whatever else it reads stays as it was at that moment.
 *
 * Only call it from event handlers, effects, timers and subscriptions. Never call it during
 * render: it runs the callback from the last committed render, not the one in progress.
 * A layout effect's cleanup also sees the previous render's callback.
 *
 * @example
 * const onSelect = useEventHandler(() => select(itemId));
 *
 * @example
 * // Puts back the value as it was when editing started, ignoring later changes to it
 * const onCancel = useEventHandler(() => setDraft(value), { updateWhen: [isEditing] });
 */
export const useEventHandler = <TCallback extends AnyFn>(callback: TCallback, options?: EventHandlerOptions): TCallback => {
  const updateWhen = options?.updateWhen;
  const [pinned, setPinned] = useState<PinnedCallback<TCallback> | undefined>(updateWhen ? { callback, updateWhen } : undefined);

  let current = callback;
  if (updateWhen) {
    if (!pinned || hasListChanged(pinned.updateWhen, updateWhen)) {
      // Adjusting state while rendering: React re-runs this component straight away with the new pin
      setPinned({ callback, updateWhen });
    } else {
      current = pinned.callback;
    }
  }

  const callbackRef = useRef<TCallback>(current);

  // An insertion effect, so the ref is current before any child's layout or passive effect runs
  // (child effects run before the parent's). Only assign the ref here.
  useInsertionEffect(() => {
    callbackRef.current = current;
  });

  return useCallback((...args: Parameters<TCallback>): ReturnType<TCallback> => callbackRef.current(...args), []) as TCallback;
};
