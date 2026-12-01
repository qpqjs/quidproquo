import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

import { extractPdfPages } from './extractPdfPages';
import { FileExtractTextError } from './FileExtractTextError';

const fixture = (name: string): Uint8Array => new Uint8Array(readFileSync(join(__dirname, '..', '__fixtures__', name)));

describe('extractPdfPages', () => {
  it('reads the text of each page, in order', async () => {
    const pages = await extractPdfPages(fixture('two-pages-of-text.pdf'), 100);

    expect(pages.map((page) => page.page)).toEqual([1, 2]);
    expect(pages.every((page) => page.hasText)).toBe(true);
    expect(pages[0]!.text).toContain('Quarterly report');
    expect(pages[0]!.text).toContain('Total cost was $1,250.');
    expect(pages[1]!.text).toContain('Second page text.');
    expect(pages[0]!.text).not.toContain('Second page text.');
  });

  it('answers a page that is only a picture as having no text', async () => {
    const pages = await extractPdfPages(fixture('picture-only.pdf'), 100);

    expect(pages).toEqual([{ page: 1, text: '', hasText: false }]);
  });

  it('refuses a file that is not a PDF', async () => {
    const reading = extractPdfPages(new TextEncoder().encode('just some words'), 100);

    await expect(reading).rejects.toBeInstanceOf(FileExtractTextError);
    await expect(reading).rejects.toMatchObject({ code: 'Invalid', message: 'The file could not be read as a PDF.' });
  });

  it('refuses an empty file', async () => {
    await expect(extractPdfPages(new Uint8Array(0), 100)).rejects.toMatchObject({ code: 'Invalid' });
  });

  it('refuses a PDF with more pages than it is allowed to read, saying how many it has', async () => {
    await expect(extractPdfPages(fixture('two-pages-of-text.pdf'), 1)).rejects.toMatchObject({
      code: 'TooLarge',
      message: 'The PDF has 2 pages; at most 1 are read.',
    });
  });

  it('reads a second file after a first, so nothing is left held from one to the next', async () => {
    await extractPdfPages(fixture('picture-only.pdf'), 100);

    expect((await extractPdfPages(fixture('two-pages-of-text.pdf'), 100)).length).toBe(2);
  });
});
