import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFolderPath } from './eventDocAiChatFolderPath';

/**
 * Where one part of a chat's file lives on the chat blobs drive. A chat's files sit in the chat's own folder, apart
 * from the document's assets, so a file id asked for under another chat finds nothing.
 */
export const eventDocAiChatFilePath = (docId: string, chatId: string, fileId: string, part: EventDocAiChatFilePart): string =>
  `${eventDocAiChatFolderPath(docId, chatId)}/files/${fileId}/${part}`;
