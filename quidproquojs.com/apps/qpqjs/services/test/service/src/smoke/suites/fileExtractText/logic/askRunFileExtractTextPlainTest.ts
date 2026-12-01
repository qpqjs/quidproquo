import { SMOKE_PROBE_DRIVE } from '@qpqjs/constants';
import { askCatch, askFileDelete, askFileExtractText, askFileWriteTextContents, askGuidNew, AskResponse } from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';

// A text file has no pages of its own and is cut into pages of 200 lines.
const LINES_PER_PAGE = 200;

// A text file one line longer than a page is read back as two pages, and a kind of file that holds no text is
// refused by name, not answered as an unknown failure.
export function* askRunFileExtractTextPlainTest(): AskResponse<void> {
  const fileId = yield* askGuidNew();
  const filepath = `smoke/extract-text/${fileId}/original.bin`;
  const lines = Array.from({ length: LINES_PER_PAGE + 1 }, (_each, index) => `line ${index + 1} ${fileId}`);

  yield* askFileWriteTextContents(SMOKE_PROBE_DRIVE, filepath, lines.join('\n'));

  const { pageCount, pages } = yield* askFileExtractText(SMOKE_PROBE_DRIVE, filepath, 'text/csv');

  yield* askSmokeAssert(pageCount === 2, `expected 2 pages, got ${pageCount}`);
  yield* askSmokeAssert(pages[0]?.text === lines.slice(0, LINES_PER_PAGE).join('\n'), 'page 1 is not the first 200 lines');
  yield* askSmokeAssert(pages[1]?.text === lines[LINES_PER_PAGE], 'page 2 is not the line left over');

  const unreadable = yield* askCatch(askFileExtractText(SMOKE_PROBE_DRIVE, filepath, 'image/png'));

  yield* askSmokeAssert(!unreadable.success, 'an image type was read as text');
  yield* askSmokeAssert(
    !unreadable.success && unreadable.error.errorType === askFileExtractText.errorType.Unsupported,
    `an image type was refused as ${unreadable.success ? 'nothing' : unreadable.error.errorType}, not as Unsupported`,
  );

  yield* askFileDelete(SMOKE_PROBE_DRIVE, [filepath]);
}
