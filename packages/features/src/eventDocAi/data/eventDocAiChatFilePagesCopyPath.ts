import { eventDocAiChatFolderPath } from './eventDocAiChatFolderPath';

/**
 * Where a copy of some pages of a chat's PDF is kept: beside the file, named by the pages it holds. A file never
 * changes once uploaded, so a copy made once is good for as long as the chat is.
 */
export const eventDocAiChatFilePagesCopyPath = (docId: string, chatId: string, fileId: string, fromPage: number, toPage: number): string =>
  `${eventDocAiChatFolderPath(docId, chatId)}/files/${fileId}/pages/${fromPage}-${toPage}.pdf`;
