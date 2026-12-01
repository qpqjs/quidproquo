import { describe, expect, it } from 'vitest';

import { splitTextIntoPages } from './splitTextIntoPages';

describe('splitTextIntoPages', () => {
  it('cuts a text into pages of the given number of lines, numbered from 1', () => {
    expect(splitTextIntoPages('a\nb\nc\nd\ne', 2)).toEqual([
      { page: 1, text: 'a\nb', hasText: true },
      { page: 2, text: 'c\nd', hasText: true },
      { page: 3, text: 'e', hasText: true },
    ]);
  });

  it('reads windows and old mac line endings as lines', () => {
    expect(splitTextIntoPages('a\r\nb\rc', 10)).toEqual([{ page: 1, text: 'a\nb\nc', hasText: true }]);
  });

  it('marks a page of blank lines as having no text', () => {
    expect(splitTextIntoPages('a\n\n \n', 1).map((page) => page.hasText)).toEqual([true, false, false, false]);
  });

  it('answers one empty page for an empty file', () => {
    expect(splitTextIntoPages('', 200)).toEqual([{ page: 1, text: '', hasText: false }]);
  });
});
