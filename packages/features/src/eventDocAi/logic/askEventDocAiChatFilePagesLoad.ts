import { AskResponse, FileExtractTextResult } from '@qpqjs/core';

import { askEventDocAiChatFileMetaRead } from '../data/askEventDocAiChatFileMetaRead';
import { askEventDocAiChatFileMetaWrite } from '../data/askEventDocAiChatFileMetaWrite';
import { askEventDocAiChatFilePagesRead } from '../data/askEventDocAiChatFilePagesRead';
import { askEventDocAiChatFilePagesWrite } from '../data/askEventDocAiChatFilePagesWrite';
import { askEventDocAiChatFileTextExtract } from '../data/askEventDocAiChatFileTextExtract';

/**
 * The text of one of a chat's files, page by page. Anything that needs a file's text asks here, and there is no
 * "processing" state to wait on: the first ask reads the text out of the file and saves it beside the file, and
 * every later ask reads what was saved. The page facts are added to the file's meta at the same time.
 *
 * A file never changes once uploaded, so what is saved never goes stale, and two asks at once save the same thing.
 * The caller has already checked the file belongs to the chat. Fails as the extract text action does when the
 * file cannot be read.
 */
export function* askEventDocAiChatFilePagesLoad(
  docId: string,
  chatId: string,
  fileId: string,
  mediaType: string,
): AskResponse<FileExtractTextResult> {
  const saved = yield* askEventDocAiChatFilePagesRead(docId, chatId, fileId);

  if (saved) {
    return saved;
  }

  const pages = yield* askEventDocAiChatFileTextExtract(docId, chatId, fileId, mediaType);

  yield* askEventDocAiChatFilePagesWrite(docId, chatId, fileId, pages);

  const meta = yield* askEventDocAiChatFileMetaRead(docId, chatId, fileId);

  if (meta) {
    yield* askEventDocAiChatFileMetaWrite(docId, chatId, {
      ...meta,
      pageCount: pages.pageCount,
      pagesWithoutText: pages.pages.filter((page) => !page.hasText).length,
    });
  }

  return pages;
}
