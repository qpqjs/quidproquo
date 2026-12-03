import type { FileTextLine, FileTextPage } from '@qpqjs/core';

import { FileExtractTextError } from './FileExtractTextError';
import { loadPdfJs } from './loadPdfJs';

// The parts of pdf.js used here, named so the rest of this file does not lean on the whole of its types.
// A piece of text carries where it was drawn: transform holds its left edge and its baseline as the last two numbers,
// in the page's own units measured from the page's bottom left, and width and height are its size in those units.
type PdfTextItem = { str?: string; hasEOL?: boolean; transform?: number[]; width?: number; height?: number };
// view is the page's own corners: left, bottom, right, top.
// A field of a form the PDF holds: what it is called, what is filled in, and its corners (left, bottom, right, top)
// in the page's own units. A filled-in form keeps what was typed here and not in the page's text.
type PdfFormField = { subtype?: string; fieldName?: string; fieldValue?: unknown; rect?: number[]; hidden?: boolean; password?: boolean };
type PdfPage = {
  getTextContent: () => Promise<{ items: PdfTextItem[] }>;
  getAnnotations: () => Promise<PdfFormField[]>;
  cleanup: () => void;
  view?: number[];
};
type PdfDocument = { numPages: number; getPage: (pageNumber: number) => Promise<PdfPage> };

// pdf.js names the failure on the error it throws.
const errorName = (error: unknown): string => (error instanceof Error ? error.name : '');

// The whole of a page's text, as pdf.js gives it: its pieces run together, with a new line where pdf.js marks one.
const joinPageText = (items: PdfTextItem[]): string =>
  items
    .map((item) => (item.str === undefined ? '' : `${item.str}${item.hasEOL ? '\n' : ''}`))
    .join('')
    .trim();

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

// Four decimal places is finer than a pixel on any screen, and keeps what is saved small.
const round = (value: number): number => Math.round(value * 10_000) / 10_000;

type Box = { left: number; bottom: number; right: number; top: number };

// Where one piece of text was drawn, in the page's own units from its bottom left. A piece with no size (pdf.js
// reports some spacing that way) has no box.
const boxOf = (item: PdfTextItem): Box | undefined => {
  const [left, bottom] = [item.transform?.[4], item.transform?.[5]];

  if (left === undefined || bottom === undefined || !item.width || !item.height) {
    return undefined;
  }

  return { left, bottom, right: left + item.width, top: bottom + item.height };
};

const around = (boxes: Box[]): Box => ({
  left: Math.min(...boxes.map((box) => box.left)),
  bottom: Math.min(...boxes.map((box) => box.bottom)),
  right: Math.max(...boxes.map((box) => box.right)),
  top: Math.max(...boxes.map((box) => box.top)),
});

// What a form field holds, as text. A list field holds several values.
const fieldText = (value: unknown): string => (Array.isArray(value) ? value.join(', ') : typeof value === 'string' ? value : '').trim();

/**
 * The filled-in fields of a form on a page, each as a line: the field's own name, then what it holds, with the
 * field's box. A form's answers are kept in its fields and not in the page's text, so without these a filled-in
 * form reads as its questions alone. Top to bottom, then left to right. An empty field, a hidden one and a password
 * are left out.
 */
const readFormLines = (fields: PdfFormField[], view: number[]): FileTextLine[] => {
  const [pageLeft = 0, pageBottom = 0, pageRight = 0, pageTop = 0] = view;
  const pageWidth = pageRight - pageLeft;
  const pageHeight = pageTop - pageBottom;

  if (pageWidth <= 0 || pageHeight <= 0) {
    return [];
  }

  return fields
    .flatMap((field): FileTextLine[] => {
      const value = fieldText(field.fieldValue);
      const [left, bottom, right, top] = field.rect ?? [];

      if (field.subtype !== 'Widget' || field.hidden || field.password || !value) {
        return [];
      }
      if (left === undefined || bottom === undefined || right === undefined || top === undefined) {
        return [];
      }

      const x = clamp((left - pageLeft) / pageWidth);
      const y = clamp((pageTop - top) / pageHeight);

      return [
        {
          text: field.fieldName ? `${field.fieldName}: ${value}` : value,
          x: round(x),
          y: round(y),
          w: round(Math.min(1 - x, clamp((right - left) / pageWidth))),
          h: round(Math.min(1 - y, clamp((top - bottom) / pageHeight))),
        },
      ];
    })
    .sort((a, b) => a.y - b.y || a.x - b.x);
};

// A gap between two pieces on one line wider than this many times the text's height is a gap between columns, not
// between words.
const COLUMN_GAP_IN_TEXT_HEIGHTS = 1.5;

// Whether a piece starts a new column: it sits well to the right of where the piece before it ended.
const startsColumn = (previous: PdfTextItem | undefined, piece: PdfTextItem): boolean => {
  const before = previous ? boxOf(previous) : undefined;
  const after = boxOf(piece);

  return !!before && !!after && after.left - before.right > COLUMN_GAP_IN_TEXT_HEIGHTS * (after.top - after.bottom);
};

/**
 * A page's text a line at a time, each with the box around it. pdf.js gives text in pieces and marks where a line
 * ends, so a line is the pieces up to each mark, and its box is the one around all of them. A line that runs across
 * columns (a label on the left and another far to its right, the cells of a table row) is cut at each wide gap, so
 * each part gets a box of its own and a box never covers the space between two columns. The box is turned into
 * fractions of the page measured from the top left, which is how anything that draws a page counts. A line with no
 * words in it is left out.
 */
const readPageLines = (items: PdfTextItem[], view: number[]): FileTextLine[] => {
  const [pageLeft = 0, pageBottom = 0, pageRight = 0, pageTop = 0] = view;
  const pageWidth = pageRight - pageLeft;
  const pageHeight = pageTop - pageBottom;
  const lines: FileTextLine[] = [];
  let pieces: PdfTextItem[] = [];

  const endLine = () => {
    const text = pieces
      .map((piece) => piece.str ?? '')
      .join('')
      .trim();
    const boxes = pieces.flatMap((piece) => boxOf(piece) ?? []);

    if (text && boxes.length > 0 && pageWidth > 0 && pageHeight > 0) {
      const box = around(boxes);

      // Text drawn partly off the page is kept, with its box cut to the page's edge.
      const x = clamp((box.left - pageLeft) / pageWidth);
      const y = clamp((pageTop - box.top) / pageHeight);

      lines.push({
        text,
        x: round(x),
        y: round(y),
        w: round(Math.min(1 - x, clamp((box.right - box.left) / pageWidth))),
        h: round(Math.min(1 - y, clamp((box.top - box.bottom) / pageHeight))),
      });
    }

    pieces = [];
  };

  items.forEach((item) => {
    // The piece that last had a size is the one to measure the gap from: pdf.js puts sizeless spacing between pieces.
    const previous = [...pieces].reverse().find((piece) => boxOf(piece));

    if (startsColumn(previous, item)) {
      endLine();
    }

    pieces.push(item);

    if (item.hasEOL) {
      endLine();
    }
  });
  endLine();

  return lines;
};

/**
 * A PDF's text, page by page, with each page's size and its text a line at a time with where each line sits. A page
 * with nothing to read as text (a scan, a picture) comes back with hasText false and no lines. What is filled in
 * to a form's fields is read too, after the page's own text. Nothing is drawn and
 * no font or character map is loaded: this reads the text the file holds.
 *
 * Throws FileExtractTextError: Invalid for a file that is not a readable PDF or is locked with a password, and
 * TooLarge for one with more pages than maxPages.
 */
export const extractPdfPages = async (bytes: Uint8Array, maxPages: number): Promise<FileTextPage[]> => {
  const pdfjs = await loadPdfJs<PdfDocument>();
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
      const { items } = await page.getTextContent();
      const view = page.view ?? [];
      // A form's answers follow the page's own text, so a filled-in form reads as its questions and then what was
      // filled in, each answer led by its field's name.
      const formLines = readFormLines(await page.getAnnotations(), view);
      const text = [joinPageText(items), ...formLines.map((line) => line.text)].filter(Boolean).join('\n');
      const [pageLeft = 0, pageBottom = 0, pageRight = 0, pageTop = 0] = view;

      page.cleanup();
      pages.push({
        page: pageNumber,
        text,
        hasText: text.length > 0,
        w: round(pageRight - pageLeft),
        h: round(pageTop - pageBottom),
        lines: [...readPageLines(items, view), ...formLines],
      });
    }

    return pages;
  } finally {
    await loadingTask.destroy();
  }
};
