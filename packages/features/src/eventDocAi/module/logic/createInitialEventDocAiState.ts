import { EventDocAiState } from '../types/EventDocAiState';

/**
 * The chat's state before anything has loaded. An app that keeps state of its own beside the chat passes its
 * starting value, which becomes `appState`.
 */
export const createInitialEventDocAiState = <TAppState = unknown>(appState?: TAppState): EventDocAiState<TAppState> => ({
  chats: [],
  activeChatId: null,
  chatRows: [],
  chatMessages: [],
  streamSegments: [],
  isStreaming: false,
  isHistoryStale: false,
  stagedFiles: [],
  isLoadingChats: false,
  isLoadingHistory: false,
  isSending: false,
  error: null,
  appState,
});
