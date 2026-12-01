/**
 * The objects kept for one file a chat holds. The value is the object's name in the file's folder on the chat
 * blobs drive, so a member's value must never change.
 */
export enum EventDocAiChatFilePart {
  // The file as it was uploaded, whatever its type. It is always stored as .bin (raw bytes): what kind of file it is
  // is recorded in its meta, never read from this name.
  Original = 'original.bin',
  // Facts about the file: what was known when it was uploaded, and what has been worked out since.
  Meta = 'meta.json',
  // The file's text, page by page, built the first time it is needed.
  Pages = 'pages.json',
}
