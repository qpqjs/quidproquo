// A file id is one this module minted: letters, digits and hyphens. Anything else could step out of the chat's folder.
const CHAT_FILE_ID = /^[A-Za-z0-9-]{1,64}$/;

/**
 * Whether a value is the shape of a chat file id. A file id reaches the server from a browser or from a model, and
 * it becomes part of a path on a drive, so it is checked before it is used for anything.
 */
export const isEventDocAiChatFileId = (fileId: unknown): fileId is string => typeof fileId === 'string' && CHAT_FILE_ID.test(fileId);
