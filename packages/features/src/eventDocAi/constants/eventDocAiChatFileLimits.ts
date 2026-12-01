/**
 * What may be uploaded into a chat. The kinds are the ones a chat's tools can read: text is read out of a PDF or a
 * text file, and an image is looked at. The size matches the most text is read out of in one go.
 */
export const EVENT_DOC_AI_CHAT_FILE_LIMITS = {
  // Thirty megabytes.
  maxBytes: 30 * 1024 * 1024,
  maxFilenameLength: 255,
  mediaTypes: [
    'application/pdf',
    'text/plain',
    'text/csv',
    'text/markdown',
    'application/json',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
  ],
};
