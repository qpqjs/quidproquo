import { AskResponse, askStateRead } from '@qpqjs/core';

import type { EventDocAiState } from '../types/EventDocAiState';

/**
 * The state the app keeps beside the chat's, for a story of the app. `initialAppState` is answered until the app's
 * state has been set, and is the same value the app's reducer was made with.
 */
export function* askEventDocAiAppStateRead<TAppState>(initialAppState: TAppState): AskResponse<TAppState> {
  const { appState } = yield* askStateRead<EventDocAiState<TAppState>>();

  return appState ?? initialAppState;
}
