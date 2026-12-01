/**
 * Names one of a chat's files on a request. Only the id is taken from the caller: what the file is called and what
 * kind it is are read from what was recorded when it was uploaded.
 */
export type EventDocAiChatFileRef = {
  fileId: string;
};
