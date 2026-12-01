import { captureRequester } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { askFileCopyPdfPages } from './askFileCopyPdfPages';
import { FileActionType } from './FileActionType';

describe('askFileCopyPdfPages', () => {
  it('yields a CopyPdfPages action carrying the drive, both filepaths, the pages and the scope', () => {
    const { action } = captureRequester(askFileCopyPdfPages('drive', 'f/original.bin', 'f/pages/3-4.pdf', 3, 4, 'scope-a'));

    expect(action).toEqual({
      type: FileActionType.CopyPdfPages,
      payload: { drive: 'drive', filepath: 'f/original.bin', targetFilepath: 'f/pages/3-4.pdf', fromPage: 3, toPage: 4, scope: 'scope-a' },
    });
  });

  it('returns what the runtime resolves', () => {
    const made = { pageCount: 2, sourcePageCount: 40, size: 5120 };
    const { returned } = captureRequester(askFileCopyPdfPages('drive', 'f/original.bin', 'f/pages/3-4.pdf', 3, 4), made);

    expect(returned).toEqual(made);
  });

  it('names every way it can fail', () => {
    expect(Object.keys(askFileCopyPdfPages.errorType)).toEqual(['FileNotFound', 'InvalidScope', 'Invalid', 'OutOfRange', 'TooLarge']);
  });
});
