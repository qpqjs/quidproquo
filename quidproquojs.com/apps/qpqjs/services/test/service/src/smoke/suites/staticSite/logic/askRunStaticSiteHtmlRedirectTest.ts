import { AskResponse } from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { askStaticSiteFetchPage } from './askStaticSiteFetchPage';

/**
 * An address with the file name redirects (301) to the clean one, so each page has one address. With a query
 * string it is answered from the file instead, since the edge function does not rebuild query strings.
 */
export function* askRunStaticSiteHtmlRedirectTest(): AskResponse<void> {
  const redirects: [string, string][] = [
    ['/about.html', '/about'],
    ['/guides/getting-started.html', '/guides/getting-started'],
    ['/index.html', '/'],
  ];

  for (const [path, location] of redirects) {
    const page = yield* askStaticSiteFetchPage(path);
    yield* askSmokeAssert(page.response.status === 301, `[${path}] returned [${page.response.status}], expected a 301`);
    yield* askSmokeAssert(
      page.response.headers.location === location,
      `[${path}] redirected to [${page.response.headers.location}], expected [${location}]`,
    );
  }

  const withQuery = yield* askStaticSiteFetchPage('/about.html?from=smoke');
  yield* askSmokeAssert(
    withQuery.response.status === 200 && withQuery.pageId === 'about',
    `[/about.html?from=smoke] returned [${withQuery.response.status}] page [${withQuery.pageId}], expected 200 about`,
  );
}
