import { describe, expect, it } from 'vitest';

import { EventDocAiEffect } from '../effects/EventDocAiEffect';
import type { EventDocAiEffects } from '../effects/EventDocAiEffects';
import { createEventDocAiAppReducer } from './createEventDocAiAppReducer';
import { createInitialEventDocAiState } from './createInitialEventDocAiState';

type Notes = { notes: string[] };
type NoteAdded = { type: 'app/NoteAdded'; payload: string };

const notesReducer = (appState: Notes, effect: NoteAdded): [Notes, boolean] =>
  effect.type === 'app/NoteAdded' ? [{ notes: [...appState.notes, effect.payload] }, true] : [appState, false];

const reducer = createEventDocAiAppReducer(notesReducer, { notes: [] });

describe('createEventDocAiAppReducer', () => {
  it("reduces the chat's own effects as the chat does, and keeps the app's state", () => {
    const state = createInitialEventDocAiState<Notes>({ notes: ['kept'] });

    const [next, handled] = reducer(state, { type: EventDocAiEffect.SetActiveChat, payload: { chatId: 'chat-1' } } as EventDocAiEffects);

    expect(handled).toBe(true);
    expect(next.activeChatId).toBe('chat-1');
    expect(next.appState).toBe(state.appState);
  });

  it("gives an effect of the app to the app's reducer, with only the app's state, and leaves the chat's state alone", () => {
    const state = { ...createInitialEventDocAiState<Notes>({ notes: ['first'] }), activeChatId: 'chat-1' };

    const [next, handled] = reducer(state, { type: 'app/NoteAdded', payload: 'second' });

    expect(handled).toBe(true);
    expect(next).toEqual({ ...state, appState: { notes: ['first', 'second'] } });
  });

  it("starts the app's state from the initial value when none has been set", () => {
    const [next] = reducer(createInitialEventDocAiState<Notes>(), { type: 'app/NoteAdded', payload: 'first' });

    expect(next.appState).toEqual({ notes: ['first'] });
  });

  it('leaves an effect neither reducer knows unhandled, with the state as it was', () => {
    const state = createInitialEventDocAiState<Notes>({ notes: [] });

    const [next, handled] = reducer(state, { type: 'other/Effect', payload: 'x' } as unknown as NoteAdded);

    expect(handled).toBe(false);
    expect(next).toBe(state);
  });
});
