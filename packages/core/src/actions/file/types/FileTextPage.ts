import type { FileTextLine } from './FileTextLine';

/** One page of a file's text. */
export type FileTextPage = {
  // Counted from 1.
  page: number;
  // The whole of the page's text.
  text: string;
  // False for a page with nothing to read as text, which in a PDF usually means a scan or a picture.
  hasText: boolean;
  // The page's size, in the file's own units (points, for a PDF). Not set for a file that has no layout, such as a
  // text file.
  w?: number;
  h?: number;
  // The same text a line at a time, each with where it sits on the page, in reading order. Not set for a file that
  // has no layout.
  lines?: FileTextLine[];
};
