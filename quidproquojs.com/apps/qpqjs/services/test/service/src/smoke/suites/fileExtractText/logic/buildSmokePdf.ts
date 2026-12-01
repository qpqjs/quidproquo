// One page's drawing: a line of words in the page's only font, or nothing at all.
const pageStream = (words: string): string => (words ? `BT /F1 10 Tf 20 120 Td (${words}) Tj ET` : '');

/**
 * A small real PDF with one page per entry: that entry's words, or an empty page for an empty string. It is written
 * out object by object with a correct cross reference table, in plain ASCII, so a test can make a file with words
 * of its own choosing and save it as text. The words must not hold brackets or backslashes, which a PDF treats
 * specially, and must fit on one line of the page (about 150 characters): words drawn past the edge of a page are
 * not read back.
 */
export const buildSmokePdf = (pages: string[]): string => {
  const streams = pages.map(pageStream);
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${streams.map((_stream, index) => `${4 + index * 2} 0 R`).join(' ')}] /Count ${streams.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ...streams.flatMap((stream, index) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 200] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + index * 2} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    ]),
  ];

  // Each object's distance from the start of the file, which the table at the end lists.
  const header = '%PDF-1.4\n';
  const bodies = objects.map((body, index) => `${index + 1} 0 obj\n${body}\nendobj\n`);
  const offsets = bodies.map((_body, index) => header.length + bodies.slice(0, index).join('').length);
  const body = `${header}${bodies.join('')}`;

  return [
    body,
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`,
    offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join(''),
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${body.length}\n%%EOF\n`,
  ].join('');
};
