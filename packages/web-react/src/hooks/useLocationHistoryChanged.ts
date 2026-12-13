import { useEffect } from 'react';

import { useEffectCallback } from './useEffectCallback';

/**
 * Calls a function whenever the visitor moves back or forward through the browser's history.
 * It does not fire for history entries the page adds itself (pushState or replaceState), only
 * for moves between entries, which is when the address changes without the page asking for it.
 * @param onChanged What to run after the address has changed.
 */
export function useLocationHistoryChanged(onChanged: () => void): void {
  // Stable identity so a caller passing a fresh arrow each render doesn't
  // remove and re-add the listener.
  const stableOnChanged = useEffectCallback(onChanged);

  useEffect(() => {
    const handlePopState = () => {
      stableOnChanged();
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [stableOnChanged]);
}
