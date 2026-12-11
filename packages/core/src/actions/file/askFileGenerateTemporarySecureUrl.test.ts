import { captureRequester } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { askFileGenerateTemporarySecureUrl } from './askFileGenerateTemporarySecureUrl';
import { FileActionType } from './FileActionType';

describe('askFileGenerateTemporarySecureUrl', () => {
  it('yields a GenerateTemporarySecureUrl action carrying the drive, filepath and expiry', () => {
    const { action } = captureRequester(askFileGenerateTemporarySecureUrl('drive', 'path/file.txt', 60000));

    expect(action).toEqual({
      type: FileActionType.GenerateTemporarySecureUrl,
      payload: { drive: 'drive', filepath: 'path/file.txt', expirationMs: 60000 },
    });
  });

  it('returns the url the runtime resolves', () => {
    const { returned } = captureRequester(askFileGenerateTemporarySecureUrl('drive', 'path/file.txt', 60000), 'https://signed');

    expect(returned).toBe('https://signed');
  });

  it('carries the name to download the file under', () => {
    const { action } = captureRequester(
      askFileGenerateTemporarySecureUrl('drive', 'path/original.bin', 60000, undefined, { downloadFilename: 'report.pdf' }),
    );

    expect(action.payload.downloadFilename).toBe('report.pdf');
  });

  it('carries the Cache-Control header the link answers with', () => {
    const { action } = captureRequester(askFileGenerateTemporarySecureUrl('drive', 'path/file.txt', 60000, undefined, { cacheControl: 'no-store' }));

    expect(action.payload.cacheControl).toBe('no-store');
  });

  it('forwards the scope onto the payload', () => {
    const { action } = captureRequester(askFileGenerateTemporarySecureUrl('drive', 'path/file.txt', 60000, 'scope-a'));

    expect(action.payload.scope).toBe('scope-a');
  });
});
