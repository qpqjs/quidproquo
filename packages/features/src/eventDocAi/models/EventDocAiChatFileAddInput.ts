/** A file to add to a chat from the server, such as one a tool fetched. */
export type EventDocAiChatFileAddInput = {
  filename: string;
  mediaType: string;
  // The file's bytes, base64 encoded.
  base64Data: string;
  // Who or what added the file, recorded in its meta where an upload records the person.
  addedBy: string;
  // Names the file's id, for a caller that wants adding the same thing twice to answer the one file. Letters, digits
  // and hyphens. Left out, an id is made.
  fileId?: string;
};
