import { askFileCopyPdfPages, askFileReadBinaryContents, FileActionType, FileCopyPdfPagesResult } from '@qpqjs/core';
import { buildTestQpqConfig, invokeProcessor } from '@qpqjs/testing';

import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it, vi } from 'vitest';

import { extractPdfPages } from './utils/extractPdfPages';
import { getFileCopyPdfPagesActionProcessor } from './getFileCopyPdfPagesActionProcessor';

const fixtureBase64 = (name: string): string => readFileSync(join(__dirname, '__fixtures__', name)).toString('base64');

// The read and the write run as small stories of their own, which are logged like any other.
const silentLogger = { enableLogs: async () => {}, log: () => {}, waitToFinishWriting: async () => {}, moveToPermanentStorage: async () => {} };

type Written = { drive: string; filepath: string; data: { base64Data: string; filename: string; mimetype: string }; scope?: string };

// The runtime's own file read and write, standing in for a bucket or a folder.
const run = async (payload: Record<string, unknown>, read: { base64Data?: string; error?: [string, string] }, writeError?: [string, string]) => {
  const written: Written[] = [];
  const readBinary = vi.fn(async () =>
    read.error
      ? [undefined, { errorType: read.error[0], errorText: read.error[1] }]
      : [{ base64Data: read.base64Data ?? '', filename: 'original.bin' }],
  );
  const writeBinary = vi.fn(async (writePayload: Written) => {
    written.push(writePayload);

    return writeError ? [undefined, { errorType: writeError[0], errorText: writeError[1] }] : [undefined];
  });
  const processors = await getFileCopyPdfPagesActionProcessor(buildTestQpqConfig(), async () => null);
  const [result, error] = await invokeProcessor<FileCopyPdfPagesResult>(
    processors[FileActionType.CopyPdfPages]!,
    { drive: 'chat-drive', filepath: 'f1/original.bin', targetFilepath: 'f1/pages/2-2.pdf', fromPage: 2, toPage: 2, ...payload },
    {
      actionProcessors: { [FileActionType.ReadBinaryContents]: readBinary, [FileActionType.WriteBinaryContents]: writeBinary },
      logger: silentLogger,
    },
  );

  return { result, error, readBinary, written };
};

describe('getFileCopyPdfPagesActionProcessor', () => {
  it("reads the PDF and writes the copied pages through the runtime's own file processors, under the same scope", async () => {
    const { result, error, readBinary, written } = await run({ scope: 'TENANT#t1' }, { base64Data: fixtureBase64('two-pages-of-text.pdf') });

    expect(error).toBeUndefined();
    expect(readBinary.mock.calls[0]![0]).toEqual({ drive: 'chat-drive', filepath: 'f1/original.bin', scope: 'TENANT#t1' });
    expect(written).toHaveLength(1);
    expect(written[0]).toMatchObject({ drive: 'chat-drive', filepath: 'f1/pages/2-2.pdf', scope: 'TENANT#t1' });
    expect(written[0]!.data).toMatchObject({ filename: '2-2.pdf', mimetype: 'application/pdf' });

    const copied = Buffer.from(written[0]!.data.base64Data, 'base64');
    const pages = await extractPdfPages(new Uint8Array(copied), 100);

    expect(result).toEqual({ pageCount: 1, sourcePageCount: 2, size: copied.byteLength });
    expect(pages).toHaveLength(1);
    expect(pages[0]!.text).toContain('Second page text.');
  });

  it('answers pages the PDF does not have as OutOfRange, and writes nothing', async () => {
    const { error, written } = await run({ fromPage: 2, toPage: 5 }, { base64Data: fixtureBase64('two-pages-of-text.pdf') });

    expect(error).toMatchObject({
      errorType: askFileCopyPdfPages.errorType.OutOfRange,
      errorText: 'The PDF has 2 pages; pages 2 to 5 were asked for.',
    });
    expect(written).toEqual([]);
  });

  it('answers a file that is not a PDF as Invalid', async () => {
    const { error } = await run({}, { base64Data: Buffer.from('just some words').toString('base64') });

    expect(error).toMatchObject({ errorType: askFileCopyPdfPages.errorType.Invalid, errorText: 'The file could not be read as a PDF.' });
  });

  it('passes on that the file is not there', async () => {
    const { error } = await run({}, { error: [askFileReadBinaryContents.errorType.FileNotFound, 'no such file'] });

    expect(error).toMatchObject({ errorType: askFileCopyPdfPages.errorType.FileNotFound, errorText: 'no such file' });
  });

  it('passes on a failure of the write as it came', async () => {
    const { error } = await run({}, { base64Data: fixtureBase64('two-pages-of-text.pdf') }, ['SomeWriteError', 'disk full']);

    expect(error).toMatchObject({ errorType: 'SomeWriteError', errorText: 'disk full' });
  });
});
