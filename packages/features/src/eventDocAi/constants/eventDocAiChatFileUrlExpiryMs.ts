/** How long a link to upload a file into a chat works: long enough for a big file on a slow line. */
export const EVENT_DOC_AI_CHAT_FILE_UPLOAD_URL_EXPIRY_MS = 5 * 60_000;

/** How long a link to one of a chat's files works. Short, because anyone holding the link can read the file until it expires. */
export const EVENT_DOC_AI_CHAT_FILE_DOWNLOAD_URL_EXPIRY_MS = 60_000;
