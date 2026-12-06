import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';

import { useEventHandlers } from './useEventHandlers';

type Handlers = Record<string, any>;

/**
 * Renders the hook over a handlers object that can be swapped by rerendering.
 */
const renderHandlers = (initial: Handlers, names?: readonly string[]) =>
  renderHook(({ handlers }: { handlers: Handlers }) => useEventHandlers(handlers, names), {
    initialProps: { handlers: initial },
  });

describe('useEventHandlers', () => {
  it('keeps each function identity and calls the latest version', () => {
    const { result, rerender } = renderHandlers({ onClick: (n: number) => `a${n}` });

    const first = result.current.onClick;
    rerender({ handlers: { onClick: (n: number) => `b${n}` } });

    expect(result.current.onClick).toBe(first);
    expect(first(2)).toBe('b2');
  });

  it('leaves values that are not functions untouched', () => {
    const { result } = renderHandlers({ label: 'x', onClick: undefined, count: 3 });

    expect(result.current).toEqual({ label: 'x', onClick: undefined, count: 3 });
  });

  it('only wraps the named handlers when names are given', () => {
    const { result, rerender } = renderHandlers({ onClick: () => 1, render: () => 1 }, ['onClick']);

    const first = result.current;
    rerender({ handlers: { onClick: () => 2, render: () => 2 } });

    expect(result.current.onClick).toBe(first.onClick);
    expect(result.current.render).not.toBe(first.render);
  });

  it('gives a new key its own wrapper without disturbing the others', () => {
    const { result, rerender } = renderHandlers({ a: () => 'a1' });

    const a = result.current.a;
    rerender({ handlers: { a: () => 'a2', b: () => 'b2' } });

    expect(result.current.a).toBe(a);
    expect(result.current.b()).toBe('b2');
  });

  it('turns a removed key into a no-op and gives it a new wrapper when it returns', () => {
    const { result, rerender } = renderHandlers({ a: () => 'a1' });

    const a = result.current.a;
    rerender({ handlers: {} });

    expect(result.current.a).toBeUndefined();
    expect(a()).toBeUndefined();

    rerender({ handlers: { a: () => 'a3' } });

    expect(result.current.a).not.toBe(a);
    expect(result.current.a()).toBe('a3');
  });

  it('does not call a handler with the handlers object as this', () => {
    const { result } = renderHandlers({
      whoAmI(this: unknown) {
        return this;
      },
    });

    expect(result.current.whoAmI()).toBeUndefined();
  });
});
