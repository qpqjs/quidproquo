import { createRef, forwardRef, StrictMode, useEffect, useLayoutEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';

import { smartMemo } from './smartMemo';

type CardProps = {
  label: string;
  onClick: () => void;
  onOther?: () => void;
};

/**
 * Builds a card component that counts its renders.
 */
const createCard = () => {
  const renders = vi.fn();
  const Card = (props: CardProps) => {
    renders();
    return <button onClick={props.onClick}>{props.label}</button>;
  };
  return { Card, renders };
};

describe('smartMemo', () => {
  it('skips the render when only a listed handler changes, and still calls the latest one', () => {
    const { Card, renders } = createCard();
    const SmartCard = smartMemo(Card, { handlerNames: ['onClick'] });
    const clicked: number[] = [];
    const App = ({ id }: { id: number }) => <SmartCard label="x" onClick={() => clicked.push(id)} />;

    const { rerender, getByText } = render(<App id={1} />);
    rerender(<App id={2} />);
    fireEvent.click(getByText('x'));

    expect(renders).toHaveBeenCalledTimes(1);
    expect(clicked).toEqual([2]);
  });

  it('behaves the same under StrictMode', () => {
    const { Card, renders } = createCard();
    const SmartCard = smartMemo(Card, { handlerNames: ['onClick'] });
    const clicked: number[] = [];
    const App = ({ id }: { id: number }) => (
      <StrictMode>
        <SmartCard label="x" onClick={() => clicked.push(id)} />
      </StrictMode>
    );

    const { rerender, getByText } = render(<App id={1} />);
    const rendersAfterMount = renders.mock.calls.length;
    rerender(<App id={2} />);
    fireEvent.click(getByText('x'));

    expect(renders).toHaveBeenCalledTimes(rendersAfterMount);
    expect(clicked).toEqual([2]);
  });

  it('re-renders when a prop that is not a listed handler changes', () => {
    const { Card, renders } = createCard();
    const SmartCard = smartMemo(Card, { handlerNames: ['onClick'] });

    const { rerender } = render(<SmartCard label="x" onClick={() => undefined} onOther={() => undefined} />);
    rerender(<SmartCard label="x" onClick={() => undefined} onOther={() => undefined} />);
    rerender(<SmartCard label="y" onClick={() => undefined} onOther={() => undefined} />);

    expect(renders).toHaveBeenCalledTimes(3);
  });

  it('re-renders when an optional listed handler appears or goes away', () => {
    const { Card, renders } = createCard();
    const SmartCard = smartMemo(Card, { handlerNames: ['onClick', 'onOther'] });

    const { rerender } = render(<SmartCard label="x" onClick={() => undefined} />);
    rerender(<SmartCard label="x" onClick={() => undefined} onOther={() => undefined} />);
    rerender(<SmartCard label="x" onClick={() => undefined} onOther={() => undefined} />);
    rerender(<SmartCard label="x" onClick={() => undefined} />);

    expect(renders).toHaveBeenCalledTimes(3);
  });

  it('treats every function prop named on* as a handler when no names are given', () => {
    const { Card, renders } = createCard();
    const SmartCard = smartMemo(Card);
    const clicked: number[] = [];
    const App = ({ id }: { id: number }) => <SmartCard label="x" onClick={() => clicked.push(id)} onOther={() => {}} />;

    const { rerender, getByText } = render(<App id={1} />);
    rerender(<App id={2} />);
    fireEvent.click(getByText('x'));

    expect(renders).toHaveBeenCalledTimes(1);
    expect(clicked).toEqual([2]);
  });

  it('leaves a function prop not named on* alone when no names are given', () => {
    const renders = vi.fn();
    const Labelled = (props: { getLabel: () => string; only: string; once: () => void }) => {
      renders();
      return <span>{props.getLabel()}</span>;
    };
    const SmartLabelled = smartMemo(Labelled);
    const once = () => {};
    const App = ({ label }: { label: string }) => <SmartLabelled getLabel={() => label} once={once} only="x" />;

    const { rerender, getByText } = render(<App label="first" />);
    rerender(<App label="second" />);

    expect(renders).toHaveBeenCalledTimes(2);
    expect(getByText('second')).toBeTruthy();
  });

  it('is plain memo when the list of handlers is empty', () => {
    const { Card, renders } = createCard();
    const SmartCard = smartMemo(Card, { handlerNames: [] });
    const onClick = () => undefined;

    const { rerender } = render(<SmartCard label="x" onClick={onClick} />);
    rerender(<SmartCard label="x" onClick={onClick} />);
    rerender(<SmartCard label="x" onClick={() => undefined} />);

    expect(renders).toHaveBeenCalledTimes(2);
  });

  it('gives arePropsEqual the props with stable handlers', () => {
    const { Card, renders } = createCard();
    const arePropsEqual = vi.fn((prev: CardProps, next: CardProps) => prev.onClick === next.onClick);
    const SmartCard = smartMemo(Card, { handlerNames: ['onClick'], arePropsEqual });

    const { rerender } = render(<SmartCard label="x" onClick={() => undefined} />);
    rerender(<SmartCard label="y" onClick={() => undefined} />);

    expect(arePropsEqual).toHaveReturnedWith(true);
    expect(renders).toHaveBeenCalledTimes(1);
  });

  it('lets a child effect in the same commit call the latest handler', () => {
    const seen: string[] = [];
    const Probe = ({ onReady, tick }: { onReady: () => string; tick: number }) => {
      useLayoutEffect(() => {
        seen.push(`layout:${onReady()}`);
      }, [tick, onReady]);
      useEffect(() => {
        seen.push(`passive:${onReady()}`);
      }, [tick, onReady]);
      return null;
    };
    const SmartProbe = smartMemo(Probe, { handlerNames: ['onReady'] });
    const App = ({ value }: { value: number }) => <SmartProbe onReady={() => `v${value}`} tick={value} />;

    const { rerender } = render(<App value={1} />);
    rerender(<App value={2} />);

    expect(seen).toEqual(['layout:v1', 'passive:v1', 'layout:v2', 'passive:v2']);
  });

  it('passes a ref through to a component that takes one', () => {
    const Input = forwardRef<HTMLInputElement, { onChange: () => void }>(function Input(props, ref) {
      return <input ref={ref} onChange={props.onChange} />;
    });
    const SmartInput = smartMemo(Input, { handlerNames: ['onChange'] });
    const PlainInput = smartMemo(Input);
    const smartRef = createRef<HTMLInputElement>();
    const plainRef = createRef<HTMLInputElement>();

    render(
      <>
        <SmartInput ref={smartRef} onChange={() => undefined} />
        <PlainInput ref={plainRef} onChange={() => undefined} />
      </>,
    );

    expect(smartRef.current).toBeInstanceOf(HTMLInputElement);
    expect(plainRef.current).toBeInstanceOf(HTMLInputElement);
  });

  it('logs no React warning when the wrapped component takes no ref', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { Card } = createCard();
    const SmartCard = smartMemo(Card, { handlerNames: ['onClick'] });

    render(<SmartCard label="x" onClick={() => undefined} />);

    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('names the component for dev tools, with a fallback for an anonymous one', () => {
    const { Card } = createCard();

    expect(smartMemo(Card, { handlerNames: ['onClick'] }).displayName).toBe('SmartMemo(Card)');
    expect(smartMemo(Card).displayName).toBe('SmartMemo(Card)');
    expect(
      smartMemo(
        (
          () => () =>
            null
        )(),
      ).displayName,
    ).toBe('SmartMemo(Component)');
  });

  it('only accepts the names of function props', () => {
    const { Card } = createCard();

    // @ts-expect-error label is not a function prop
    smartMemo(Card, { handlerNames: ['label'] });
    // @ts-expect-error onClik is not a prop
    smartMemo(Card, { handlerNames: ['onClik'] });

    expect(true).toBe(true);
  });
});
