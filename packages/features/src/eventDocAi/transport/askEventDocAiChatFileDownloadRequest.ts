import { AskResponse } from '@qpqjs/core';

import { EVENT_DOC_AI_REQUEST_TIMEOUT_MS } from '../constants/eventDocAiRequestTimeoutMs';
import { askEventDocAiServiceRequest } from '../logic/askEventDocAiServiceRequest';
import type { EventDocAiChatFileDownloadPayload, EventDocAiChatFileDownloadResult } from '../models';
import { EVENT_DOC_AI_METHOD_CHAT_FILE_DOWNLOAD } from '../module/constants/eventDocAiMethodNames';

/** A short-lived link to one file that has been sent in a chat. */
export function* askEventDocAiChatFileDownloadRequest(payload: EventDocAiChatFileDownloadPayload): AskResponse<EventDocAiChatFileDownloadResult> {
  return yield* askEventDocAiServiceRequest<EventDocAiChatFileDownloadResult, EventDocAiChatFileDownloadPayload>(
    EVENT_DOC_AI_METHOD_CHAT_FILE_DOWNLOAD,
    payload,
    { timeoutMs: EVENT_DOC_AI_REQUEST_TIMEOUT_MS },
  );
}
