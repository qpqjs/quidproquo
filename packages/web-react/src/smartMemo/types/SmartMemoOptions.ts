import { HandlerKeys } from '../../hooks/types/HandlerKeys';

/**
 * Options for `smartMemo`.
 */
export type SmartMemoOptions<TProps extends object, TKey extends HandlerKeys<TProps>> = {
  /**
   * Callback props to keep the same identity across renders, so a caller can pass an inline
   * closure (`onClick={() => select(id)}`) without defeating the memo. The component may only
   * call these from events and effects, never during render.
   */
  handlerNames?: readonly TKey[];
  /**
   * Passed straight to React.memo. It sees the props after the listed handlers have been made
   * stable, so those always compare as equal.
   */
  arePropsEqual?: (prevProps: Readonly<TProps>, nextProps: Readonly<TProps>) => boolean;
};
