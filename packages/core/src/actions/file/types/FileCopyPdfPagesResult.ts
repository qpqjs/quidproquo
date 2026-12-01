/** What copying pages out of a PDF made. */
export type FileCopyPdfPagesResult = {
  // How many pages the new PDF has.
  pageCount: number;
  // How many pages the PDF they were copied from has.
  sourcePageCount: number;
  // The size of the new PDF, in bytes.
  size: number;
};
