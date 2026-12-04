import type { EventDocAiEffects } from '../effects/EventDocAiEffects';
import { eventDocAiReducer } from '../eventDocAiReducer';
import type { EventDocAiState } from '../types/EventDocAiState';

/**
 * The reducer for a chat runtime whose app keeps state of its own in `appState`. The chat's own effects are reduced
 * as always. Any other effect is offered to the app's reducer, which sees and answers only the app's state; an effect
 * neither handles is left unhandled, so it still bubbles. `initialAppState` stands in until the app's state is set.
 */
export const createEventDocAiAppReducer =
  <TAppState, TAppEffect extends { type: string; payload: any }>(
    appReducer: (appState: TAppState, effect: TAppEffect) => [TAppState, boolean],
    initialAppState: TAppState,
  ) =>
  (state: EventDocAiState<TAppState>, effect: EventDocAiEffects | TAppEffect): [EventDocAiState<TAppState>, boolean] => {
    const [chatState, isChatEffect] = eventDocAiReducer(state, effect as EventDocAiEffects);

    if (isChatEffect) {
      return [chatState as EventDocAiState<TAppState>, true];
    }

    const [appState, isAppEffect] = appReducer(state.appState ?? initialAppState, effect as TAppEffect);

    return isAppEffect ? [{ ...state, appState }, true] : [state, false];
  };
