/**
 * Encodes one piece of a URL that is about to be signed, so that it arrives exactly as it was signed. On top of
 * `encodeURIComponent` it encodes `! ' ( ) *`: a browser or an HTTP client is free to rewrite those on the way out (a
 * browser turns `'` in a query string into `%27`), and a signature made over the other spelling no longer matches.
 */
export const encodeSignedUrlComponent = (value: string): string =>
  encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
