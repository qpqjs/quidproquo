import { StateActionType } from '@qpqjs/core';
import { runStory } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { createInitialEventDocAiState } from '../logic/createInitialEventDocAiState';
import { askEventDocAiAppStateRead } from './askEventDocAiAppStateRead';

describe('askEventDocAiAppStateRead', () => {
  it("answers the app's state kept beside the chat's", () => {
    const appState = { notes: ['kept'] };

    expect(runStory(askEventDocAiAppStateRead({ notes: [] as string[] }), { [StateActionType.Read]: createInitialEventDocAiState(appState) })).toBe(
      appState,
    );
  });

  it("answers the initial value until the app's state has been set", () => {
    const initial = { notes: [] as string[] };

    expect(runStory(askEventDocAiAppStateRead(initial), { [StateActionType.Read]: createInitialEventDocAiState() })).toBe(initial);
  });
});
