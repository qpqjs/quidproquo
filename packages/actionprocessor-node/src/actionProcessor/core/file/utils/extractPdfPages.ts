import type { FileTextPage } from '@qpqjs/core';

import { FileExtractTextError } from './FileExtractTextError';

// The parts of pdf.js used here, named so the rest of this file does not lean on the whole of its types.
type PdfTextItem = { str?: string; hasEOL?: boolean };
type PdfPage = { getTextContent: () => Promise<{ items: PdfTextItem[] }>; cleanup: () => void };
type PdfDocument = { numPages: number; getPage: (pageNumber: number) => Promise<PdfPage> };
type PdfLoadingTask = { promise: Promise<PdfDocument>; destroy: () => Promise<void> };
type PdfJs = { getDocument: (source: Record<string, unknown>) => PdfLoadingTask };

// pdf.js names the failure on the error it throws.
const errorName = (error: unknown): string => (error instanceof Error ? error.name : '');

const loadPdfJs = async (): Promise<PdfJs> => {
  // pdf.js does its parsing in a "worker". Outside a browser it runs that worker in this same thread, and finds it
  // by importing a file path it works out at run time, which a bundler cannot follow. Handing it the worker here,
  // by a plain import, is what lets this run from a bundle.
  // @ts-expect-error pdf.js ships no types for its worker file.
  const worker = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = worker;

  return (await import('pdfjs-dist/legacy/build/pdf.mjs')) as unknown as PdfJs;
};

const readPageText = async (page: PdfPage): Promise<string> => {
  const content = await page.getTextContent();

  return content.items
    .map((item) => (item.str === undefined ? '' : `${item.str}${item.hasEOL ? '\n' : ''}`))
    .join('')
    .trim();
};

/**
 * A PDF's text, page by page. A page with nothing to read as text (a scan, a picture) comes back with hasText
 * false. Nothing is drawn and no font or character map is loaded: this reads the text the file holds.
 *
 * Throws FileExtractTextError: Invalid for a file that is not a readable PDF or is locked with a password, and
 * TooLarge for one with more pages than maxPages.
 */
export const extractPdfPages = async (bytes: Uint8Array, maxPages: number): Promise<FileTextPage[]> => {
  const pdfjs = await loadPdfJs();
  // isEvalSupported off: a PDF is untrusted input, and pdf.js must not build code from it.
  const loadingTask = pdfjs.getDocument({ data: bytes, isEvalSupported: false, useSystemFonts: false, verbosity: 0 });

  try {
    const document = await loadingTask.promise.catch((error: unknown) => {
      throw new FileExtractTextError(
        'Invalid',
        errorName(error) === 'PasswordException' ? 'The PDF is locked with a password.' : 'The file could not be read as a PDF.',
      );
    });

    if (document.numPages > maxPages) {
      throw new FileExtractTextError('TooLarge', `The PDF has ${document.numPages} pages; at most ${maxPages} are read.`);
    }

    const pages: FileTextPage[] = [];

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const text = await readPageText(page);

      page.cleanup();
      pages.push({ page: pageNumber, text, hasText: text.length > 0 });
    }

    return pages;
  } finally {
    await loadingTask.destroy();
  }
};
