import type { FileTextPage } from './FileTextPage';

/** A file's text, page by page, in order. */
export type FileExtractTextResult = {
  // Which shape of answer this is, for anything that keeps one: see FILE_EXTRACT_TEXT_VERSION.
  version: number;
  pageCount: number;
  pages: FileTextPage[];
};
