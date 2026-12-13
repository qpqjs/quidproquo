import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

import { useLocationHistoryChanged } from './useLocationHistoryChanged';

const moveThroughHistory = () => window.dispatchEvent(new PopStateEvent('popstate'));

describe('useLocationHistoryChanged', () => {
  it('invokes the callback when the visitor moves through history', () => {
    const onChanged = vi.fn();
    renderHook(() => useLocationHistoryChanged(onChanged));

    moveThroughHistory();

    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('does not fire when the page adds a history entry itself', () => {
    const onChanged = vi.fn();
    renderHook(() => useLocationHistoryChanged(onChanged));

    window.history.pushState({}, '', '?page=added');

    expect(onChanged).not.toHaveBeenCalled();
  });

  it('calls the latest callback after a re-render', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ onChanged }) => useLocationHistoryChanged(onChanged), { initialProps: { onChanged: first } });

    rerender({ onChanged: second });
    moveThroughHistory();

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('removes the listener on unmount', () => {
    const onChanged = vi.fn();
    const { unmount } = renderHook(() => useLocationHistoryChanged(onChanged));

    unmount();
    moveThroughHistory();

    expect(onChanged).not.toHaveBeenCalled();
  });
});
