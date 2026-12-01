/**
 * A file attached to a chat message, as the message's file row and the browser's chip carry it. The file itself is
 * one of the chat's own files, kept in the chat's folder on the chat blobs drive and never among the document's
 * assets. These are facts about it, taken from the file's meta when the message was sent; the contents are never
 * here. A tool reads the file by its fileId.
 */
export type EventDocAiAttachment = {
  fileId: string;
  filename: string;
  mediaType: string;
  // In bytes.
  size: number;
  // How many pages of text the file has, once that has been worked out. Not set for an image.
  pageCount?: number;
};
