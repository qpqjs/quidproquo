import { describe, expect, it } from 'vitest';

import { buildFileDownloadContentDisposition } from './buildFileDownloadContentDisposition';

describe('buildFileDownloadContentDisposition', () => {
  it('names the download, plainly and in the encoded form', () => {
    expect(buildFileDownloadContentDisposition('Q3 report.pdf')).toBe(`attachment; filename="Q3 report.pdf"; filename*=UTF-8''Q3%20report.pdf`);
  });

  it('keeps a name with other alphabets in the encoded form and stands in for them in the plain one', () => {
    expect(buildFileDownloadContentDisposition('résumé.pdf')).toBe(`attachment; filename="r_sum_.pdf"; filename*=UTF-8''r%C3%A9sum%C3%A9.pdf`);
  });

  it('cannot be broken out of by a name with quotes, slashes or line breaks', () => {
    const header = buildFileDownloadContentDisposition('a"; x=\\"\r\nSet-Cookie: b=1.pdf');

    expect(header).not.toMatch(/[\r\n]/);
    expect(header.startsWith('attachment; filename="a_; x=__Set-Cookie: b=1.pdf"; filename*=UTF-8\'\'')).toBe(true);
  });

  it('falls back to a name when there is nothing left of the one given', () => {
    expect(buildFileDownloadContentDisposition(' \n ')).toBe(`attachment; filename="download"; filename*=UTF-8''download`);
  });
});
