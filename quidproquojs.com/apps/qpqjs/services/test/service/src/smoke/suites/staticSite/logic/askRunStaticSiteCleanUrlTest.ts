import { AskResponse } from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { askStaticSiteFetchPage } from './askStaticSiteFetchPage';

/** Each address without `.html` is answered 200, as html, by its own page: home, a page, a section page beside its folder, and a page inside it. */
export function* askRunStaticSiteCleanUrlTest(): AskResponse<void> {
  const expected: [string, string][] = [
    ['/', 'home'],
    ['/about', 'about'],
    ['/guides', 'guides'],
    ['/guides/getting-started', 'getting-started'],
    ['/about?from=smoke', 'about'],
  ];

  for (const [path, pageId] of expected) {
    const page = yield* askStaticSiteFetchPage(path);
    yield* askSmokeAssert(page.response.status === 200, `[${path}] returned [${page.response.status}], expected 200`);
    yield* askSmokeAssert(page.pageId === pageId, `[${path}] was answered by page [${page.pageId}], expected [${pageId}]`);
    yield* askSmokeAssert(
      /text\/html/.test(page.response.headers['content-type'] ?? ''),
      `[${path}] came back as [${page.response.headers['content-type']}], expected text/html`,
    );
  }

  const css = yield* askStaticSiteFetchPage('/style.css');
  yield* askSmokeAssert(css.response.status === 200, `[/style.css] returned [${css.response.status}], expected 200`);
}
