import type { SetActiveChatPayload } from '../effects/EventDocAiSetActiveChatEffect';
import type { EventDocAiState } from '../types/EventDocAiState';

export const setActiveChat = (state: EventDocAiState, { chatId }: SetActiveChatPayload): EventDocAiState => ({
  ...state,
  activeChatId: chatId,
  // A staged file was uploaded into the chat that was open, so it cannot go with a message in another.
  stagedFiles: chatId === state.activeChatId ? state.stagedFiles : [],
});
