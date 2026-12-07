import { type ComponentType, createElement, forwardRef, memo, type NamedExoticComponent } from 'react';

import { HandlerKeys } from '../hooks/types/HandlerKeys';
import { useEventHandlers } from '../hooks/useEventHandlers';
import { SmartMemoOptions } from './types/SmartMemoOptions';

/**
 * True for a prop named like an event handler: `on` followed by a capital letter (`onClick`).
 */
const isHandlerName = (name: string): boolean => /^on[A-Z]/.test(name);

/**
 * React.memo, plus stable wrappers for the component's event handler props.
 *
 * A thin outer component re-renders with the parent, keeps the latest handlers in a ref and hands
 * stable functions (and any ref) to an inner memo(Component), which does the skipping.
 *
 * With no `handlerNames`, every function prop named `on` plus a capital letter is treated as an
 * event handler. List the names to choose them yourself; an empty list gives exactly
 * memo(Component, arePropsEqual).
 *
 * @example
 * export const ItemCard = smartMemo(ItemCardComponent);
 * <ItemCard onClick={() => select(itemId)} />
 */
export function smartMemo<TProps extends object, TKey extends HandlerKeys<TProps> = never>(
  Component: ComponentType<TProps>,
  options: SmartMemoOptions<TProps, TKey> = {},
): NamedExoticComponent<TProps> {
  const { handlerNames, arePropsEqual } = options;
  const componentName = Component.displayName || Component.name || 'Component';

  const Memoised = memo(Component, arePropsEqual);

  if (handlerNames?.length === 0) {
    Memoised.displayName = `SmartMemo(${componentName})`;
    return Memoised as unknown as NamedExoticComponent<TProps>;
  }

  Memoised.displayName = `Memo(${componentName})`;

  // Widened: React 18's types cannot resolve a generic props type spread onto a memo component.
  const Inner = Memoised as unknown as ComponentType<TProps>;

  // forwardRef so a ref given to the wrapper still reaches a component that takes one
  const SmartMemo = forwardRef<unknown, TProps>((props, ref) => {
    const names: readonly HandlerKeys<TProps>[] = handlerNames ?? (Object.keys(props).filter(isHandlerName) as HandlerKeys<TProps>[]);
    const stableProps = useEventHandlers(props as TProps, names);
    return createElement(Inner, ref === null ? stableProps : { ...stableProps, ref });
  });

  SmartMemo.displayName = `SmartMemo(${componentName})`;
  return SmartMemo as unknown as NamedExoticComponent<TProps>;
}
