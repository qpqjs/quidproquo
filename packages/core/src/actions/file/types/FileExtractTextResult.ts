import type { FileTextPage } from './FileTextPage';

/** A file's text, page by page, in order. */
export type FileExtractTextResult = {
  pageCount: number;
  pages: FileTextPage[];
};
