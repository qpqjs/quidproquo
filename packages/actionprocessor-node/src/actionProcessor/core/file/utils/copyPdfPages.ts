import { FileCopyPdfPagesError } from './FileCopyPdfPagesError';
import { loadPdfJs } from './loadPdfJs';

type PdfDocument = {
  numPages: number;
  // Pages are named by their place counted from 0.
  extractPages: (pageInfos: { document: null; includePages: number[] }[]) => Promise<Uint8Array>;
};

// pdf.js names the failure on the error it throws.
const errorName = (error: unknown): string => (error instanceof Error ? error.name : '');

/**
 * A new PDF holding pages fromPage to toPage of the one given, both counted from 1 and both included, with how many
 * pages the one given has. The pages are copied as they are and nothing is drawn.
 *
 * Throws FileCopyPdfPagesError: Invalid for a file that is not a readable PDF or is locked with a password,
 * OutOfRange when the pages are not ones the PDF has, and TooLarge for more pages than maxPages.
 */
export const copyPdfPages = async (
  bytes: Uint8Array,
  fromPage: number,
  toPage: number,
  maxPages: number,
): Promise<{ bytes: Uint8Array; sourcePageCount: number }> => {
  if (!Number.isInteger(fromPage) || !Number.isInteger(toPage) || fromPage < 1 || toPage < fromPage) {
    throw new FileCopyPdfPagesError('OutOfRange', `Pages ${fromPage} to ${toPage} are not a run of pages.`);
  }

  if (toPage - fromPage + 1 > maxPages) {
    throw new FileCopyPdfPagesError('TooLarge', `${toPage - fromPage + 1} pages were asked for; at most ${maxPages} are copied.`);
  }

  const pdfjs = await loadPdfJs<PdfDocument>();
  // isEvalSupported off: a PDF is untrusted input, and pdf.js must not build code from it.
  const loadingTask = pdfjs.getDocument({ data: bytes, isEvalSupported: false, useSystemFonts: false, verbosity: 0 });

  try {
    const document = await loadingTask.promise.catch((error: unknown) => {
      throw new FileCopyPdfPagesError(
        'Invalid',
        errorName(error) === 'PasswordException' ? 'The PDF is locked with a password.' : 'The file could not be read as a PDF.',
      );
    });

    if (toPage > document.numPages) {
      throw new FileCopyPdfPagesError('OutOfRange', `The PDF has ${document.numPages} pages; pages ${fromPage} to ${toPage} were asked for.`);
    }

    const includePages = Array.from({ length: toPage - fromPage + 1 }, (_each, index) => fromPage - 1 + index);
    const copied = await document.extractPages([{ document: null, includePages }]).catch(() => {
      throw new FileCopyPdfPagesError('Invalid', 'The pages could not be copied out of the PDF.');
    });

    return { bytes: copied, sourcePageCount: document.numPages };
  } finally {
    await loadingTask.destroy();
  }
};
