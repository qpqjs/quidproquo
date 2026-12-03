import { askFileExtractText, askFileReadBinaryContents, FILE_EXTRACT_TEXT_VERSION, FileActionType, FileExtractTextResult } from '@qpqjs/core';
import { buildTestQpqConfig, invokeProcessor } from '@qpqjs/testing';

import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it, vi } from 'vitest';

import { FILE_EXTRACT_TEXT_LIMITS } from './utils/fileExtractTextLimits';
import { getFileExtractTextActionProcessor } from './getFileExtractTextActionProcessor';

const fixtureBase64 = (name: string): string => readFileSync(join(__dirname, '__fixtures__', name)).toString('base64');

// The read runs as a small story of its own, which is logged like any other.
const silentLogger = { enableLogs: async () => {}, log: () => {}, waitToFinishWriting: async () => {}, moveToPermanentStorage: async () => {} };

// The runtime's own file read, standing in for a bucket or a folder: answers the bytes given, or the error given.
const run = async (payload: Record<string, unknown>, read: { base64Data?: string; error?: [string, string] }) => {
  const readBinary = vi.fn(async () =>
    read.error
      ? [undefined, { errorType: read.error[0], errorText: read.error[1] }]
      : [{ base64Data: read.base64Data ?? '', filename: 'original.bin' }],
  );
  const processors = await getFileExtractTextActionProcessor(buildTestQpqConfig(), async () => null);
  const processor = processors[FileActionType.ExtractText]!;
  const [result, error] = await invokeProcessor<FileExtractTextResult>(
    processor,
    { drive: 'chat-drive', filepath: 'doc-1/chat-1/files/f1/original.bin', ...payload },
    { actionProcessors: { [FileActionType.ReadBinaryContents]: readBinary }, logger: silentLogger },
  );

  return { result, error, readBinary };
};

describe('getFileExtractTextActionProcessor', () => {
  it("reads a PDF through the runtime's own file read and answers its pages", async () => {
    const { result, error, readBinary } = await run(
      { mediaType: 'application/pdf', scope: 'TENANT#t1' },
      { base64Data: fixtureBase64('two-pages-of-text.pdf') },
    );

    expect(error).toBeUndefined();
    expect(result!.pageCount).toBe(2);
    expect(result!.pages[1]!.text).toContain('Second page text.');
    expect(result!.version).toBe(FILE_EXTRACT_TEXT_VERSION);
    expect(result!.pages[1]!.lines!.map((line) => line.text)).toContain('Second page text.');
    expect(readBinary.mock.calls[0]![0]).toEqual({ drive: 'chat-drive', filepath: 'doc-1/chat-1/files/f1/original.bin', scope: 'TENANT#t1' });
  });

  it('answers a picture-only PDF as a page with no text', async () => {
    const { result } = await run({ mediaType: 'application/pdf' }, { base64Data: fixtureBase64('picture-only.pdf') });

    expect(result).toEqual({
      version: FILE_EXTRACT_TEXT_VERSION,
      pageCount: 1,
      pages: [{ page: 1, text: '', hasText: false, w: expect.any(Number), h: expect.any(Number), lines: [] }],
    });
  });

  it('cuts a text file into pages of lines', async () => {
    const text = Array.from({ length: FILE_EXTRACT_TEXT_LIMITS.textLinesPerPage + 1 }, (_each, index) => `line ${index + 1}`).join('\n');
    const { result } = await run({ mediaType: 'text/csv; charset=utf-8' }, { base64Data: Buffer.from(text).toString('base64') });

    expect(result!.pageCount).toBe(2);
    expect(result!.pages[0]!.text.startsWith('line 1\nline 2')).toBe(true);
    expect(result!.pages[1]!.text).toBe(`line ${FILE_EXTRACT_TEXT_LIMITS.textLinesPerPage + 1}`);
    // A text file has no layout, so its pages carry no size and no boxes.
    expect(result!.pages[0]).not.toHaveProperty('lines');
    expect(result!.pages[0]).not.toHaveProperty('w');
  });

  it('refuses a kind of file text cannot be read from, without reading it', async () => {
    const { error, readBinary } = await run({ mediaType: 'image/png' }, { base64Data: 'AAEC' });

    expect(error).toMatchObject({
      errorType: askFileExtractText.errorType.Unsupported,
      errorText: 'Text cannot be read from a file of type image/png.',
    });
    expect(readBinary).not.toHaveBeenCalled();
  });

  it('passes on that the file is not there', async () => {
    const { error } = await run({ mediaType: 'application/pdf' }, { error: [askFileReadBinaryContents.errorType.FileNotFound, 'no such file'] });

    expect(error).toMatchObject({ errorType: askFileExtractText.errorType.FileNotFound, errorText: 'no such file' });
  });

  it('passes on any other failure of the read as it came', async () => {
    const { error } = await run(
      { mediaType: 'application/pdf' },
      { error: [askFileReadBinaryContents.errorType.InvalidStorageClass, 'in cold storage'] },
    );

    expect(error).toMatchObject({ errorType: askFileReadBinaryContents.errorType.InvalidStorageClass, errorText: 'in cold storage' });
  });

  it('answers a file that is not a PDF as Invalid', async () => {
    const { error } = await run({ mediaType: 'application/pdf' }, { base64Data: Buffer.from('just some words').toString('base64') });

    expect(error).toMatchObject({ errorType: askFileExtractText.errorType.Invalid, errorText: 'The file could not be read as a PDF.' });
  });

  it('refuses a file over the size limit before reading its text', async () => {
    const tooBig = Buffer.alloc(FILE_EXTRACT_TEXT_LIMITS.maxBytes + 1, 0x61).toString('base64');
    const { error } = await run({ mediaType: 'text/plain' }, { base64Data: tooBig });

    expect(error?.errorType).toBe(askFileExtractText.errorType.TooLarge);
  });
});
