/**
 * The folder on the chat blobs drive that holds everything one chat keeps there: its big row content and its
 * files. The document id comes first on purpose: a chat request is authorised against its document, so a chat id
 * sent with another document reaches a folder with nothing in it.
 */
export const eventDocAiChatFolderPath = (docId: string, chatId: string): string => `${docId}/${chatId}`;
