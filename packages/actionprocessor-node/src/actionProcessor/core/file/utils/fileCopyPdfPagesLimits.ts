/** How much is copied out of a PDF in one go. Past these the copy is refused, never done in part. */
export const FILE_COPY_PDF_PAGES_LIMITS = {
  // Thirty megabytes of PDF to copy from.
  maxBytes: 30 * 1024 * 1024,
  maxPages: 100,
};
