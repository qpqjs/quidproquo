import { askDnsResolveHosts, askNetworkRequest, AskResponse } from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { STATIC_SITE_SUBDOMAIN } from '../constants/STATIC_SITE_SUBDOMAIN';
import { StaticSitePage } from './StaticSitePage';

/**
 * Requests `path` from the static site demo on its deployed host without following redirects, and reads
 * which page answered from the `qpq-smoke-page` meta tag every page in the demo carries.
 */
export function* askStaticSiteFetchPage(path: string): AskResponse<StaticSitePage> {
  const [host] = yield* askDnsResolveHosts({ subdomain: STATIC_SITE_SUBDOMAIN });
  yield* askSmokeAssert(!!host, 'the static site demo resolved to no host');

  const response = yield* askNetworkRequest<string, undefined>('GET', `https://${host}${path}`, { responseType: 'text', followRedirects: false });
  const pageId = /<meta name="qpq-smoke-page" content="([^"]+)"/.exec(response.data ?? '')?.[1] ?? null;

  return { response, pageId };
}
