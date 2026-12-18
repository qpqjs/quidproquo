import { describe, expect, it } from 'vitest';

import { buildStorageDriveCdnPathFunctionCode } from './buildStorageDriveCdnPathFunctionCode';

/** Runs the function source the way CloudFront would, returning what it answers for one request. */
const runHandler = (method: string, uri: string) =>
  new Function(`${buildStorageDriveCdnPathFunctionCode()}\nreturn handler;`)()({ request: { method, uri, querystring: {}, headers: {} } });

const forbidden = { statusCode: 403, statusDescription: 'Forbidden' };

describe('buildStorageDriveCdnPathFunctionCode', () => {
  it('reads through the download door with the door stripped', () => {
    expect(runHandler('GET', '/download/chats/a/file.pdf').uri).toBe('/chats/a/file.pdf');
    expect(runHandler('HEAD', '/download/file.pdf').uri).toBe('/file.pdf');
  });

  it('writes through the upload door with the door stripped', () => {
    expect(runHandler('PUT', '/upload/chats/a/file.pdf').uri).toBe('/chats/a/file.pdf');
  });

  it('keeps keys that look like a door', () => {
    expect(runHandler('GET', '/download/upload/file.txt').uri).toBe('/upload/file.txt');
    expect(runHandler('PUT', '/upload/download/file.txt').uri).toBe('/download/file.txt');
  });

  it('lets a CORS preflight through either door', () => {
    expect(runHandler('OPTIONS', '/download/file.pdf').uri).toBe('/file.pdf');
    expect(runHandler('OPTIONS', '/upload/file.pdf').uri).toBe('/file.pdf');
  });

  it('refuses a method the door does not take', () => {
    expect(runHandler('PUT', '/download/file.pdf')).toEqual(forbidden);
    expect(runHandler('DELETE', '/download/file.pdf')).toEqual(forbidden);
    expect(runHandler('GET', '/upload/file.pdf')).toEqual(forbidden);
  });

  it('refuses anything outside the doors', () => {
    expect(runHandler('GET', '/file.pdf')).toEqual(forbidden);
    expect(runHandler('GET', '/')).toEqual(forbidden);
    expect(runHandler('GET', '/download/')).toEqual(forbidden);
    expect(runHandler('GET', '/downloads/file.pdf')).toEqual(forbidden);
  });
});
