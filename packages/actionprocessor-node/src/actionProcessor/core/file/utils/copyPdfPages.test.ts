import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

import { copyPdfPages } from './copyPdfPages';
import { extractPdfPages } from './extractPdfPages';

const fixture = (name: string): Uint8Array => new Uint8Array(readFileSync(join(__dirname, '..', '__fixtures__', name)));

describe('copyPdfPages', () => {
  it('makes a PDF of just the page asked for, which reads as that page', async () => {
    const copied = await copyPdfPages(fixture('two-pages-of-text.pdf'), 2, 2, 100);
    const pages = await extractPdfPages(copied.bytes, 100);

    expect(copied.sourcePageCount).toBe(2);
    expect(pages).toHaveLength(1);
    expect(pages[0]!.text).toContain('Second page text.');
    expect(pages[0]!.text).not.toContain('Quarterly report');
  });

  it('keeps a run of pages in order', async () => {
    const copied = await copyPdfPages(fixture('two-pages-of-text.pdf'), 1, 2, 100);
    const pages = await extractPdfPages(copied.bytes, 100);

    expect(pages.map((page) => page.page)).toEqual([1, 2]);
    expect(pages[0]!.text).toContain('Quarterly report');
    expect(pages[1]!.text).toContain('Second page text.');
  });

  it('copies a page that is only a picture', async () => {
    const copied = await copyPdfPages(fixture('picture-only.pdf'), 1, 1, 100);

    expect(await extractPdfPages(copied.bytes, 100)).toMatchObject([{ page: 1, text: '', hasText: false }]);
  });

  it.each([
    ['a page past the end', 2, 3, 'OutOfRange', 'The PDF has 2 pages; pages 2 to 3 were asked for.'],
    ['a run that ends before it starts', 2, 1, 'OutOfRange', 'Pages 2 to 1 are not a run of pages.'],
    ['a page before the first', 0, 1, 'OutOfRange', 'Pages 0 to 1 are not a run of pages.'],
    ['part of a page', 1.5, 2, 'OutOfRange', 'Pages 1.5 to 2 are not a run of pages.'],
  ])('refuses %s', async (_label: string, fromPage: number, toPage: number, code: string, message: string) => {
    await expect(copyPdfPages(fixture('two-pages-of-text.pdf'), fromPage, toPage, 100)).rejects.toMatchObject({ code, message });
  });

  it('refuses more pages than are copied in one go', async () => {
    await expect(copyPdfPages(fixture('two-pages-of-text.pdf'), 1, 2, 1)).rejects.toMatchObject({ code: 'TooLarge' });
  });

  it('refuses a file that is not a PDF', async () => {
    await expect(copyPdfPages(new TextEncoder().encode('just some words'), 1, 1, 100)).rejects.toMatchObject({
      code: 'Invalid',
      message: 'The file could not be read as a PDF.',
    });
  });
});
