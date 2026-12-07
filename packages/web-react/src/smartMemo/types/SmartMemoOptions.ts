import { HandlerKeys } from '../../hooks/types/HandlerKeys';

/**
 * Options for `smartMemo`.
 */
export type SmartMemoOptions<TProps extends object, TKey extends HandlerKeys<TProps>> = {
  /**
   * Callback props to keep the same identity across renders, so a caller can pass an inline
   * closure (`onClick={() => select(id)}`) without defeating the memo. The component may only
   * call these from events and effects, never during render.
   *
   * Left out, it is every function prop named `on` plus a capital letter (`onClick`), so a
   * function the component calls while rendering must not be named that way, or the names must
   * be listed here without it. An empty list keeps every prop as given.
   */
  handlerNames?: readonly TKey[];
  /**
   * Passed straight to React.memo. It sees the props after the listed handlers have been made
   * stable, so those always compare as equal.
   */
  arePropsEqual?: (prevProps: Readonly<TProps>, nextProps: Readonly<TProps>) => boolean;
};
