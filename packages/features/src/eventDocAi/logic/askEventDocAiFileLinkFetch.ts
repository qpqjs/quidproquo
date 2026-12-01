import { AskResponse, askStateRead, Nullable } from '@qpqjs/core';

import { askUiCatch } from '../../ui/logic/askUiCatch';
import { askEventDocAiSetError } from '../module/actionCreators/askEventDocAiSetError';
import type { EventDocAiState } from '../module/types/EventDocAiState';
import { askEventDocAiChatFileDownloadRequest } from '../transport/askEventDocAiChatFileDownloadRequest';

/**
 * A link to one of the open chat's files, for showing or downloading it, or null when there is none to give (the
 * reason is put in the chat's error). The link works for a minute, so it is asked for when it is needed and never
 * kept.
 */
export function* askEventDocAiFileLinkFetch(fileId: string): AskResponse<Nullable<string>> {
  const { activeChatId } = yield* askStateRead<EventDocAiState>();

  if (!activeChatId) {
    return null;
  }

  const result = yield* askUiCatch(askEventDocAiChatFileDownloadRequest({ chatId: activeChatId, fileId }), { askSetError: askEventDocAiSetError });

  return result.success ? result.result.url : null;
}
