import { memo, useEffect, useLayoutEffect } from 'react';
import { describe, expect, it } from 'vitest';
import { render, renderHook } from '@testing-library/react';

import { useEventHandler } from './useEventHandler';

describe('useEventHandler', () => {
  it('keeps one identity and calls the latest callback with its arguments', () => {
    const { result, rerender } = renderHook(({ cb }) => useEventHandler(cb), {
      initialProps: { cb: (n: number): string => `a${n}` },
    });

    const first = result.current;
    rerender({ cb: (n: number) => `b${n}` });

    expect(result.current).toBe(first);
    expect(result.current(1)).toBe('b1');
  });

  it('only replaces the callback when an updateWhen value changes', () => {
    const { result, rerender } = renderHook(({ value, isEditing }) => useEventHandler(() => `value ${value}`, { updateWhen: [isEditing] }), {
      initialProps: { value: 1, isEditing: false },
    });

    const first = result.current;
    rerender({ value: 2, isEditing: false });
    expect(result.current()).toBe('value 1');

    rerender({ value: 3, isEditing: true });
    expect(result.current()).toBe('value 3');

    rerender({ value: 4, isEditing: true });
    expect(result.current()).toBe('value 3');
    expect(result.current).toBe(first);
  });

  it('keeps the first callback for good when updateWhen is empty', () => {
    const { result, rerender } = renderHook(({ value }) => useEventHandler(() => value, { updateWhen: [] }), {
      initialProps: { value: 1 },
    });

    rerender({ value: 2 });

    expect(result.current()).toBe(1);
  });

  it('follows updateWhen being added and taken away between renders', () => {
    const { result, rerender } = renderHook(
      ({ value, pin }: { value: number; pin: boolean }) => useEventHandler(() => value, pin ? { updateWhen: [] } : undefined),
      { initialProps: { value: 1, pin: false } },
    );

    rerender({ value: 2, pin: true });
    rerender({ value: 3, pin: true });
    expect(result.current()).toBe(2);

    rerender({ value: 4, pin: false });
    expect(result.current()).toBe(4);
  });

  it('is already the latest when a child effect runs in the same commit', () => {
    const seen: string[] = [];

    const Child = memo(function Child({ cb, tick }: { cb: () => string; tick: number }) {
      useLayoutEffect(() => {
        seen.push(`layout:${cb()}`);
      }, [tick, cb]);
      useEffect(() => {
        seen.push(`passive:${cb()}`);
      }, [tick, cb]);
      return null;
    });

    const Parent = ({ value }: { value: number }) => {
      const cb = useEventHandler(() => `v${value}`);
      return <Child cb={cb} tick={value} />;
    };

    const { rerender } = render(<Parent value={1} />);
    rerender(<Parent value={2} />);

    expect(seen).toEqual(['layout:v1', 'passive:v1', 'layout:v2', 'passive:v2']);
  });

  it('gives a layout effect cleanup the previous callback and a passive cleanup the latest', () => {
    const seen: string[] = [];

    const Child = memo(function Child({ cb, tick }: { cb: () => string; tick: number }) {
      useLayoutEffect(() => () => void seen.push(`layoutCleanup:${cb()}`), [tick, cb]);
      useEffect(() => () => void seen.push(`passiveCleanup:${cb()}`), [tick, cb]);
      return null;
    });

    const Parent = ({ value }: { value: number }) => {
      const cb = useEventHandler(() => `v${value}`);
      return <Child cb={cb} tick={value} />;
    };

    const { rerender } = render(<Parent value={1} />);
    rerender(<Parent value={2} />);

    expect(seen).toEqual(['layoutCleanup:v1', 'passiveCleanup:v2']);
  });
});
