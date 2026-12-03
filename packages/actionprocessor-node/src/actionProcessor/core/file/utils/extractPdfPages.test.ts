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

  it("gives each page's size and its text a line at a time, each line with a box inside the page", async () => {
    const [first] = await extractPdfPages(fixture('two-pages-of-text.pdf'), 100);

    expect(first!.w).toBeCloseTo(298.08, 1);
    expect(first!.h).toBeCloseTo(420, 1);
    expect(first!.lines!.map((line) => line.text)).toEqual(['Quarterly report', 'Total cost was $1,250.']);
    for (const line of first!.lines!) {
      expect(line.w).toBeGreaterThan(0);
      expect(line.h).toBeGreaterThan(0);
      expect(line.x).toBeGreaterThanOrEqual(0);
      expect(line.y).toBeGreaterThanOrEqual(0);
      expect(line.x + line.w).toBeLessThanOrEqual(1);
      expect(line.y + line.h).toBeLessThanOrEqual(1);
    }
  });

  it('measures a box from the top left of the page, so text further down the page has a greater y', async () => {
    const [first] = await extractPdfPages(fixture('two-pages-of-text.pdf'), 100);
    const [heading, body] = first!.lines!;

    expect(heading!.y).toBeLessThan(body!.y);
    expect(heading!.y).toBeLessThan(0.1);
    // The heading is set in bigger type than the line under it.
    expect(heading!.h).toBeGreaterThan(body!.h);
  });

  it("keeps the lines and the page's text saying the same thing", async () => {
    const pages = await extractPdfPages(fixture('two-pages-of-text.pdf'), 100);
    const words = (text: string): string => text.replace(/\s+/g, ' ').trim();

    for (const page of pages) {
      expect(words(page.lines!.map((line) => line.text).join('\n'))).toBe(words(page.text));
    }
  });

  it("reads what is filled in to a form's fields, after the page's own text, each led by its field's name", async () => {
    const [page] = await extractPdfPages(fixture('filled-in-form.pdf'), 100);

    expect(page!.text).toBe('First name\nfirst_name: Marty\nis_joint: Yes');
    expect(page!.hasText).toBe(true);
    expect(page!.lines!.map((line) => line.text)).toEqual(['First name', 'first_name: Marty', 'is_joint: Yes']);
  });

  it("gives a filled-in field the box of the field itself, measured from the page's top left", async () => {
    const [page] = await extractPdfPages(fixture('filled-in-form.pdf'), 100);
    const field = page!.lines!.find((line) => line.text === 'first_name: Marty');

    // The field's corners are 100, 200 and 300, 220 on a page 400 wide and 300 high, counted from the bottom.
    expect(field).toEqual({ text: 'first_name: Marty', x: 0.25, y: 0.2667, w: 0.5, h: 0.0667 });
  });

  it('leaves out a field with nothing filled in, and a password', async () => {
    const [page] = await extractPdfPages(fixture('filled-in-form.pdf'), 100);

    expect(page!.text).not.toContain('middle_name');
    expect(page!.text).not.toContain('pin');
    expect(page!.text).not.toContain('1234');
  });

  it('answers a page that is only a picture as having no text', async () => {
    const pages = await extractPdfPages(fixture('picture-only.pdf'), 100);

    expect(pages).toEqual([{ page: 1, text: '', hasText: false, w: expect.any(Number), h: expect.any(Number), lines: [] }]);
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
