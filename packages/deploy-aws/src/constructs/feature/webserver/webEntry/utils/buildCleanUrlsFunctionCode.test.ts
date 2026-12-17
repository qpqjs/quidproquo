import { describe, expect, it } from 'vitest';

import { buildCleanUrlsFunctionCode } from './buildCleanUrlsFunctionCode';

/** Runs the function source the way CloudFront would, returning what it answers for one request. */
const runHandler = (uri: string, querystring: Record<string, unknown> = {}) =>
  new Function(`${buildCleanUrlsFunctionCode()}\nreturn handler;`)()({ request: { uri, querystring, headers: {} } });

describe('buildCleanUrlsFunctionCode', () => {
  it('serves the html file for a clean address', () => {
    expect(runHandler('/items/stone').uri).toBe('/items/stone.html');
    expect(runHandler('/').uri).toBe('/index.html');
    expect(runHandler('/robots.txt').uri).toBe('/robots.txt');
  });

  it('redirects an html address to the clean one', () => {
    expect(runHandler('/items/stone.html')).toEqual({
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: { location: { value: '/items/stone' } },
    });
  });

  it('answers an html address that has a query string from its file instead of redirecting', () => {
    expect(runHandler('/items/stone.html', { q: { value: 'a b' } }).uri).toBe('/items/stone.html');
  });
});
