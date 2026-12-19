const FALLBACK_API_HOST = 'api.development.quidproquojs.com';

/**
 * The api host beside this docs site: docs.development.quidproquojs.com reads api.development.quidproquojs.com,
 * docs.quidproquojs.com reads api.quidproquojs.com. Anywhere else (localhost) reads development.
 */
export const getRuntimeApiHost = (docsHostname: string): string =>
  docsHostname.startsWith('docs.') ? `api.${docsHostname.slice('docs.'.length)}` : FALLBACK_API_HOST;
