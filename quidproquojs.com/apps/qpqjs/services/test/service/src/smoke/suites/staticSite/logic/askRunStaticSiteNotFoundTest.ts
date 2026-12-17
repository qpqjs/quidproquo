import { AskResponse } from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { askStaticSiteFetchPage } from './askStaticSiteFetchPage';

/** An address with no page gets the site's not-found page with a real 404, at the top level, inside a folder and for a missing file. */
export function* askRunStaticSiteNotFoundTest(runId: string): AskResponse<void> {
  for (const path of [`/missing-${runId}`, `/guides/missing-${runId}`, `/missing-${runId}.css`]) {
    const page = yield* askStaticSiteFetchPage(path);
    yield* askSmokeAssert(page.response.status === 404, `[${path}] returned [${page.response.status}], expected 404`);
    yield* askSmokeAssert(page.pageId === 'not-found', `[${path}] was answered by page [${page.pageId}], expected the not-found page`);
  }
}
