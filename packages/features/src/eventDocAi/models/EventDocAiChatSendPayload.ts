import type { EventDocAiChatFileRef } from './EventDocAiChatFileRef';

export type EventDocAiChatSendPayload = {
  chatId: string;
  message: string;
  // Files already uploaded into this chat, by id.
  attachments?: EventDocAiChatFileRef[];
};
