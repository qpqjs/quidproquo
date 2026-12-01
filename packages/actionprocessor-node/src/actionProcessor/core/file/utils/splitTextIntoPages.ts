import type { FileTextPage } from '@qpqjs/core';

/**
 * A text file as pages of a set number of lines, so it can be read a part at a time like any other file. A file
 * with nothing in it is one page with no text.
 */
export const splitTextIntoPages = (text: string, linesPerPage: number): FileTextPage[] => {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const pages: FileTextPage[] = [];

  for (let start = 0; start < lines.length; start += linesPerPage) {
    const pageText = lines.slice(start, start + linesPerPage).join('\n');

    pages.push({ page: pages.length + 1, text: pageText, hasText: pageText.trim().length > 0 });
  }

  return pages;
};
