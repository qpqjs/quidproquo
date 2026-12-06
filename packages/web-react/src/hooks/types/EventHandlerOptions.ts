import { DependencyList } from 'react';

/**
 * Options for `useEventHandler`.
 */
export type EventHandlerOptions = {
  /**
   * When given, the callback is only replaced on a render where one of these values has changed;
   * until then the handler keeps calling the callback from the last such render. This is not a
   * dependency list: anything else the callback reads is frozen on purpose. `[]` keeps the first
   * callback for good. Leave it out to always call the latest callback.
   */
  updateWhen?: DependencyList;
};
