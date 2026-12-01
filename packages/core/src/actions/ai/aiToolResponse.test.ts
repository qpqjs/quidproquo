import { describe, expect, it } from 'vitest';

import { AiToolResponseType } from './AiToolResponseType';
import { buildAiToolMediaResponse } from './buildAiToolMediaResponse';
import { buildAiToolObjectResponse } from './buildAiToolObjectResponse';
import { buildAiToolTextResponse } from './buildAiToolTextResponse';
import { isAiToolResponse } from './isAiToolResponse';

const file = { type: 'file' as const, drive: 'chat-drive', filepath: 'doc-1/chat-1/files/f1/original.bin', mediaType: 'image/png' };

describe('a tool answer that says what kind it is', () => {
  it('is built as words, as an object, or as files with words when given', () => {
    expect(buildAiToolTextResponse('Three found.')).toEqual({ type: AiToolResponseType.Text, text: 'Three found.' });
    expect(buildAiToolObjectResponse({ total: 3 })).toEqual({ type: AiToolResponseType.Object, object: { total: 3 } });
    expect(buildAiToolObjectResponse([1, 2])).toEqual({ type: AiToolResponseType.Object, object: [1, 2] });
    expect(buildAiToolMediaResponse([file], 'The photo.')).toEqual({ type: AiToolResponseType.Media, text: 'The photo.', files: [file] });
    expect(buildAiToolMediaResponse([file])).toEqual({ type: AiToolResponseType.Media, files: [file] });
  });

  it('is recognised when built', () => {
    expect(isAiToolResponse(buildAiToolTextResponse(''))).toBe(true);
    expect(isAiToolResponse(buildAiToolObjectResponse({}))).toBe(true);
    expect(isAiToolResponse(buildAiToolObjectResponse([]))).toBe(true);
    expect(isAiToolResponse(buildAiToolMediaResponse([{ ...file, scope: 'TENANT#t1', filename: 'photo.png' }], 'The photo.'))).toBe(true);
  });

  it('is not recognised for a bare value, which a tool written before these existed returns', () => {
    expect(isAiToolResponse('done')).toBe(false);
    expect(isAiToolResponse({ ok: true })).toBe(false);
    expect(isAiToolResponse({ type: 'text', text: 'done' })).toBe(false);
    expect(isAiToolResponse(null)).toBe(false);
    expect(isAiToolResponse(undefined)).toBe(false);
    expect(isAiToolResponse([file])).toBe(false);
  });

  it('is not recognised when its kind is named but a part is malformed, so nothing is read for it', () => {
    expect(isAiToolResponse({ type: AiToolResponseType.Text })).toBe(false);
    expect(isAiToolResponse({ type: AiToolResponseType.Text, text: 7 })).toBe(false);
    expect(isAiToolResponse({ type: AiToolResponseType.Object, object: 'words' })).toBe(false);
    expect(isAiToolResponse({ type: AiToolResponseType.Object, object: null })).toBe(false);
    expect(isAiToolResponse({ type: AiToolResponseType.Media })).toBe(false);
    expect(isAiToolResponse({ type: AiToolResponseType.Media, files: [{ ...file, drive: undefined }] })).toBe(false);
    expect(isAiToolResponse({ type: AiToolResponseType.Media, files: [{ type: 'file', url: 'https://x/y.png', mediaType: 'image/png' }] })).toBe(
      false,
    );
    expect(isAiToolResponse({ type: AiToolResponseType.Media, text: 7, files: [file] })).toBe(false);
  });
});
