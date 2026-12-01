/** Asks for somewhere to upload one file into a chat. */
export type EventDocAiChatFileUploadPayload = {
  chatId: string;
  filename: string;
  mediaType: string;
  // In bytes.
  size: number;
};
