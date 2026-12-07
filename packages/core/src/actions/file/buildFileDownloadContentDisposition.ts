// Control characters, which must never reach a header.
// eslint-disable-next-line no-control-regex -- matching control characters is the point
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/g;

/**
 * The Content-Disposition header that makes a browser download a file and save it under a name. The name is whatever
 * a person called the file, so it is made safe for a header: the plain form keeps only characters every browser reads
 * the same way, and the full name follows in the encoded form browsers prefer when they understand it.
 */
export const buildFileDownloadContentDisposition = (filename: string): string => {
  const clean = filename.replace(CONTROL_CHARACTERS, '').trim() || 'download';
  const plain = clean.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(clean).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);

  return `attachment; filename="${plain}"; filename*=UTF-8''${encoded}`;
};
