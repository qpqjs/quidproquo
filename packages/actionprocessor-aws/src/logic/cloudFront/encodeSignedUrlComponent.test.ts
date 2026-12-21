import { describe, expect, it } from 'vitest';

import { encodeSignedUrlComponent } from './encodeSignedUrlComponent';

describe('encodeSignedUrlComponent', () => {
  it('encodes the characters encodeURIComponent leaves alone', () => {
    expect(encodeSignedUrlComponent("a!b'c(d)e*f")).toBe('a%21b%27c%28d%29e%2Af');
  });

  it('encodes everything else as encodeURIComponent does', () => {
    expect(encodeSignedUrlComponent('a b/c#d=é')).toBe(encodeURIComponent('a b/c#d=é'));
  });

  it('gives a query string and a path a URL parser does not rewrite', () => {
    const value = `attachment; filename="Bank (4).pdf"; filename*=UTF-8''Bank%20%284%29.pdf`;
    const url = `https://files.example.com/download/${encodeSignedUrlComponent("it's (1)!*.pdf")}?d=${encodeSignedUrlComponent(value)}`;

    expect(new URL(url).href).toBe(url);
  });
});
