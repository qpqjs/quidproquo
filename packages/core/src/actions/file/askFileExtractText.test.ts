import { captureRequester } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { askFileExtractText } from './askFileExtractText';
import { FileActionType } from './FileActionType';

describe('askFileExtractText', () => {
  it('yields an ExtractText action carrying the drive, the filepath and the media type', () => {
    const { action } = captureRequester(askFileExtractText('drive', 'path/original.bin', 'application/pdf'));

    expect(action).toEqual({
      type: FileActionType.ExtractText,
      payload: { drive: 'drive', filepath: 'path/original.bin', mediaType: 'application/pdf' },
    });
  });

  it('forwards the scope onto the payload', () => {
    const { action } = captureRequester(askFileExtractText('drive', 'path/original.bin', 'text/plain', 'scope-a'));

    expect(action.payload.scope).toBe('scope-a');
  });

  it('returns the pages the runtime resolves', () => {
    const pages = { pageCount: 1, pages: [{ page: 1, text: 'hello', hasText: true }] };
    const { returned } = captureRequester(askFileExtractText('drive', 'path/original.bin', 'text/plain'), pages);

    expect(returned).toBe(pages);
  });

  it('names every way it can fail', () => {
    expect(Object.keys(askFileExtractText.errorType)).toEqual(['FileNotFound', 'InvalidScope', 'Unsupported', 'Invalid', 'TooLarge']);
  });
});
