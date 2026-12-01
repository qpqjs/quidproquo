/**
 * Where to put a file being added to a chat. The browser PUTs the bytes to uploadUrl with the media type it asked
 * with as the Content-Type, then names fileId on the message it sends.
 */
export type EventDocAiChatFileUploadResult = {
  fileId: string;
  uploadUrl: string;
};
