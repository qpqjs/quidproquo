import { AiModel, AiStreamPart, AiStreamPartType } from '@qpqjs/core';

import { describe, expect, it } from 'vitest';

import { EventDocAiEffect } from './effects/EventDocAiEffect';
import type { EventDocAiEffects } from './effects/EventDocAiEffects';
import { createInitialEventDocAiState } from './logic/createInitialEventDocAiState';
import { eventDocAiReducer } from './eventDocAiReducer';

// An app keeps its own state beside the chat's in `appState`, so every effect of the chat must carry it forward
// untouched. An effect added without a payload here fails the first test, which is the reminder to add one.
const stagedFile = { localId: 'local-1', filename: 'report.pdf', mediaType: 'application/pdf', size: 10, status: 'uploading' };
const message = { role: 'user', segments: [{ type: 'text', text: 'Hello' }] };

const PAYLOADS: Record<EventDocAiEffect, unknown> = {
  [EventDocAiEffect.SetChats]: { chats: [] },
  [EventDocAiEffect.UpsertChat]: { chat: { chatId: 'chat-1', name: 'A chat' } },
  [EventDocAiEffect.SetActiveChat]: { chatId: 'chat-2' },
  [EventDocAiEffect.SetMessages]: { messages: [message] },
  [EventDocAiEffect.SetChatRows]: { chatId: 'chat-1', rows: [] },
  [EventDocAiEffect.PrependChatRows]: { chatId: 'chat-1', rows: [] },
  [EventDocAiEffect.SetChatRowContent]: { chatId: 'chat-1', sk: 'row-1', content: [] },
  [EventDocAiEffect.AppendChatMessage]: { message },
  [EventDocAiEffect.AppendStreamChunk]: { chatId: 'chat-1', part: { type: AiStreamPartType.TextDelta, id: 't1', text: 'Hel' } as AiStreamPart },
  [EventDocAiEffect.ClearStream]: { chatId: 'chat-1' },
  [EventDocAiEffect.FinalizeStream]: {
    chatId: 'chat-1',
    model: AiModel.ClaudeSonnet46,
    trailingSegments: [{ type: 'text', text: 'Done.' }],
    isPartial: false,
  },
  [EventDocAiEffect.SetLoadingChats]: { isLoading: true },
  [EventDocAiEffect.SetLoadingHistory]: { isLoading: true },
  [EventDocAiEffect.SetSending]: { isSending: true },
  [EventDocAiEffect.SetError]: { error: 'Something went wrong.' },
  [EventDocAiEffect.AddStagedFile]: { file: { ...stagedFile, localId: 'local-2' } },
  [EventDocAiEffect.UpdateStagedFile]: { localId: 'local-1', changes: { status: 'ready' } },
  [EventDocAiEffect.RemoveStagedFile]: { localId: 'local-1' },
  [EventDocAiEffect.SetStagedFiles]: { files: [] },
};

const appState = { kept: true };
const state = { ...createInitialEventDocAiState(appState), activeChatId: 'chat-1', stagedFiles: [stagedFile] } as ReturnType<
  typeof createInitialEventDocAiState<typeof appState>
>;

describe("eventDocAiReducer and the app's state", () => {
  it('has a payload here for every effect of the chat', () => {
    expect(Object.keys(PAYLOADS).sort()).toEqual(Object.values(EventDocAiEffect).sort());
  });

  it.each(Object.values(EventDocAiEffect))("%s changes the chat's state and carries the app's state forward untouched", (type: EventDocAiEffect) => {
    const [next, handled] = eventDocAiReducer(state, { type, payload: PAYLOADS[type] } as EventDocAiEffects);

    expect(handled).toBe(true);
    expect(next).not.toBe(state);
    expect(next.appState).toBe(appState);
  });

  it("starts with the app's state it was given, and with none when given none", () => {
    expect(createInitialEventDocAiState(appState).appState).toBe(appState);
    expect(createInitialEventDocAiState().appState).toBeUndefined();
  });
});
