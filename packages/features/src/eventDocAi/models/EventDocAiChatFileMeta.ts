/**
 * The facts about one of a chat's files, kept beside it as meta.json. The first group is written when the upload is
 * asked for and never changed. The second is added once it has been worked out from the file, which never changes
 * after upload, so whoever adds it always adds the same thing.
 */
export type EventDocAiChatFileMeta = {
  fileId: string;
  filename: string;
  mediaType: string;
  // In bytes, as the uploader said it would be.
  size: number;
  uploadedBy: string;
  uploadedAt: string;

  // How many pages of text the file has.
  pageCount?: number;
  // How many of those pages have nothing to read as text, which in a PDF usually means a scan.
  pagesWithoutText?: number;
};
