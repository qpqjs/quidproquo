import { Nullable } from '@qpqjs/core';

import { useRef, useSyncExternalStore } from 'react';

import { QpqRuntimeComputed } from './createQpqRuntimeComputed';
import { useQpqAreaBinding } from './useQpqAreaBinding';

type SliceCacheEntry<TState, TSlice> = {
  state: TState;
  slice: TSlice;
};

export function useQpqRuntimeComputed<TState, TSlice>(computed: QpqRuntimeComputed<TState, TSlice>, instanceName?: string): TSlice {
  const { subscribe, getSnapshot } = useQpqAreaBinding(computed.definition, instanceName);

  const sliceCache = useRef<Nullable<SliceCacheEntry<TState, TSlice>>>(null);

  // The snapshot returns a referentially stable slice so the component only
  // re-renders when its slice actually changes, not on every area update.
  // React calls it while rendering, so it is this render's own closure, not a stable wrapper.
  const getSlice = (): TSlice => {
    const state = getSnapshot();
    const cached = sliceCache.current;

    if (cached && Object.is(cached.state, state)) {
      return cached.slice;
    }

    const slice = computed.compute(state);
    const stableSlice = cached && Object.is(cached.slice, slice) ? cached.slice : slice;

    sliceCache.current = { state, slice: stableSlice };
    return stableSlice;
  };

  return useSyncExternalStore(subscribe, getSlice, getSlice);
}
