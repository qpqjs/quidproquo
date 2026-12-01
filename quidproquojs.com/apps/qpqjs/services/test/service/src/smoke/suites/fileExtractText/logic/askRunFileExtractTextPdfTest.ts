import { SMOKE_PROBE_DRIVE } from '@qpqjs/constants';
import { askFileDelete, askFileExtractText, askFileWriteTextContents, askGuidNew, AskResponse } from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { buildSmokePdf } from './buildSmokePdf';

// A PDF is written to the probe drive and its text is read back page by page, in the deployed runtime, where the
// PDF reader runs from inside the service's bundle. The words carry this run's own id, so a pass means this file
// was read, each page's words came out on that page and no other, and a page with nothing on it was reported as
// having no text.
export function* askRunFileExtractTextPdfTest(): AskResponse<void> {
  const fileId = yield* askGuidNew();
  const filepath = `smoke/extract-text/${fileId}/original.bin`;
  const first = `Smoke page one ${fileId}`;
  const second = `Smoke page two ${fileId}`;

  yield* askFileWriteTextContents(SMOKE_PROBE_DRIVE, filepath, buildSmokePdf([first, second, '']));

  const { pageCount, pages } = yield* askFileExtractText(SMOKE_PROBE_DRIVE, filepath, 'application/pdf');

  yield* askSmokeAssert(pageCount === 3, `expected 3 pages, got ${pageCount}`);
  yield* askSmokeAssert(pages.map((page) => page.page).join(',') === '1,2,3', 'pages are not numbered 1, 2, 3 in order');
  yield* askSmokeAssert(pages[0]?.text === first, `page 1 read as "${pages[0]?.text}"`);
  yield* askSmokeAssert(pages[1]?.text === second, `page 2 read as "${pages[1]?.text}"`);
  yield* askSmokeAssert(pages[0]?.hasText === true && pages[1]?.hasText === true, 'a page with words was reported as having no text');
  yield* askSmokeAssert(pages[2]?.text === '' && pages[2]?.hasText === false, 'the empty page was not reported as having no text');

  yield* askFileDelete(SMOKE_PROBE_DRIVE, [filepath]);
}
