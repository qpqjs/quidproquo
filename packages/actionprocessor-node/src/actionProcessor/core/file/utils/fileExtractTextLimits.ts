/** How much of a file is read for its text in one go. Past these the file is refused, never read in part. */
export const FILE_EXTRACT_TEXT_LIMITS = {
  // Thirty megabytes of file.
  maxBytes: 30 * 1024 * 1024,
  maxPages: 1000,
  // A text file has no pages of its own, so it is cut into pages of this many lines.
  textLinesPerPage: 200,
};
