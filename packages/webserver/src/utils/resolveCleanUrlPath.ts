import { Nullable } from '@qpqjs/core';

/** Where a request for a web entry with clean urls goes: a redirect to another address, or the stored file that answers it. */
export type CleanUrlPath = {
  /** The address to send the browser to instead, or null to answer this request. */
  redirect: Nullable<string>;
  /** The stored file that answers the request when there is no redirect. */
  uri: string;
};

/**
 * Maps a requested path to the stored file that answers it on a web entry with clean urls. `/items` reads
 * `/items.html` and `/items/` reads `/items/index.html`; `/items.html` and `/items/index.html` redirect to the
 * address without the file name. A path whose last part has a dot (`/app.js`) is a file and is left alone.
 * It must stay self contained (no imports, nothing outside its own body) because deploy embeds its source,
 * as written, in a CloudFront Function.
 */
export function resolveCleanUrlPath(uri: string): CleanUrlPath {
  if (uri.endsWith('/index.html')) {
    return { redirect: uri.slice(0, -'index.html'.length), uri };
  }

  if (uri.endsWith('.html')) {
    return { redirect: uri.slice(0, -'.html'.length), uri };
  }

  if (uri.endsWith('/')) {
    return { redirect: null, uri: `${uri}index.html` };
  }

  const lastPart = uri.slice(uri.lastIndexOf('/') + 1);

  return { redirect: null, uri: lastPart.includes('.') ? uri : `${uri}.html` };
}
