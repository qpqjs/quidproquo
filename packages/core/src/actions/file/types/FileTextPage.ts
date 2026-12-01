/** One page of a file's text. */
export type FileTextPage = {
  // Counted from 1.
  page: number;
  text: string;
  // False for a page with nothing to read as text, which in a PDF usually means a scan or a picture.
  hasText: boolean;
};
