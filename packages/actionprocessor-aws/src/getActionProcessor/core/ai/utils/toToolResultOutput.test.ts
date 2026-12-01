import { buildAiToolMediaResponse, buildAiToolObjectResponse, buildAiToolTextResponse } from '@qpqjs/core';

import { describe, expect, it, vi } from 'vitest';

import { toToolResultOutput } from './toToolResultOutput';

const failingResolver = () => {
  throw new Error('resolver should not be called');
};

describe('toToolResultOutput', () => {
  it('hands a bare value over as it always was: words as text, anything else as json', async () => {
    expect(await toToolResultOutput('done', failingResolver)).toEqual({ type: 'text', value: 'done' });
    expect(await toToolResultOutput({ total: 3 }, failingResolver)).toEqual({ type: 'json', value: { total: 3 } });
    expect(await toToolResultOutput(null, failingResolver)).toEqual({ type: 'json', value: null });
  });

  it('hands a text answer over as its words, without the wrapper', async () => {
    expect(await toToolResultOutput(buildAiToolTextResponse('Three found.'), failingResolver)).toEqual({ type: 'text', value: 'Three found.' });
  });

  it('hands an object answer over as its json, without the wrapper', async () => {
    expect(await toToolResultOutput(buildAiToolObjectResponse({ total: 3 }), failingResolver)).toEqual({ type: 'json', value: { total: 3 } });
    expect(await toToolResultOutput(buildAiToolObjectResponse([1, 2]), failingResolver)).toEqual({ type: 'json', value: [1, 2] });
  });

  it('hands an error over as an error', async () => {
    expect(await toToolResultOutput('it broke', failingResolver, true)).toEqual({ type: 'error-text', value: 'it broke' });
    expect(await toToolResultOutput({ code: 7 }, failingResolver, true)).toEqual({ type: 'error-json', value: { code: 7 } });
  });

  it('reads each file of a media answer from its drive, in its scope, and hands the bytes over', async () => {
    const resolver = vi.fn(async (_drive: string, filepath: string) => ({ base64Data: `bytes-of-${filepath}`, filename: 'stored & kept.png' }));

    const output = await toToolResultOutput(
      buildAiToolMediaResponse(
        [
          { type: 'file', drive: 'chat-drive', filepath: 'a/original.bin', scope: 'TENANT#t1', mediaType: 'image/png', filename: 'photo.png' },
          { type: 'file', drive: 'chat-drive', filepath: 'b/original.bin', mediaType: 'image/jpeg' },
        ],
        'Two photos.',
      ),
      resolver,
    );

    expect(resolver).toHaveBeenNthCalledWith(1, 'chat-drive', 'a/original.bin', 'TENANT#t1');
    expect(resolver).toHaveBeenNthCalledWith(2, 'chat-drive', 'b/original.bin', undefined);
    expect(output).toEqual({
      type: 'content',
      value: [
        { type: 'text', text: 'Two photos.' },
        { type: 'file', data: { type: 'data', data: 'bytes-of-a/original.bin' }, mediaType: 'image/png', filename: 'photo.png' },
        { type: 'file', data: { type: 'data', data: 'bytes-of-b/original.bin' }, mediaType: 'image/jpeg', filename: 'stored kept.png' },
      ],
    });
  });

  it('leaves the words out of a media answer that has none', async () => {
    const resolver = async () => ({ base64Data: 'AAEC', filename: 'f' });

    const output = await toToolResultOutput(
      buildAiToolMediaResponse([{ type: 'file', drive: 'chat-drive', filepath: 'a/original.bin', mediaType: 'image/png' }]),
      resolver,
    );

    expect(output).toEqual({
      type: 'content',
      value: [{ type: 'file', data: { type: 'data', data: 'AAEC' }, mediaType: 'image/png', filename: 'f' }],
    });
  });

  it('hands a malformed media answer over as the bare value it is, reading no file', async () => {
    const malformed = { ...buildAiToolMediaResponse([]), files: [{ type: 'file', url: 'https://x/y.png', mediaType: 'image/png' }] };

    expect(await toToolResultOutput(malformed, failingResolver)).toEqual({ type: 'json', value: malformed });
  });

  it('treats a media answer on an error as the error it is, reading no file', async () => {
    const media = buildAiToolMediaResponse([{ type: 'file', drive: 'chat-drive', filepath: 'a/original.bin', mediaType: 'image/png' }]);

    expect(await toToolResultOutput(media, failingResolver, true)).toEqual({ type: 'error-json', value: media });
  });
});
