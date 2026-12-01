import { AskResponse } from '@qpqjs/core';

import { EVENT_DOC_AI_REQUEST_TIMEOUT_MS } from '../constants/eventDocAiRequestTimeoutMs';
import { askEventDocAiServiceRequest } from '../logic/askEventDocAiServiceRequest';
import type { EventDocAiChatFileUploadPayload, EventDocAiChatFileUploadResult } from '../models';
import { EVENT_DOC_AI_METHOD_CHAT_FILE_UPLOAD } from '../module/constants/eventDocAiMethodNames';

/** Somewhere to upload one file into a chat: its id, and a short-lived link to PUT its bytes to. */
export function* askEventDocAiChatFileUploadRequest(payload: EventDocAiChatFileUploadPayload): AskResponse<EventDocAiChatFileUploadResult> {
  return yield* askEventDocAiServiceRequest<EventDocAiChatFileUploadResult, EventDocAiChatFileUploadPayload>(
    EVENT_DOC_AI_METHOD_CHAT_FILE_UPLOAD,
    payload,
    { timeoutMs: EVENT_DOC_AI_REQUEST_TIMEOUT_MS },
  );
}
