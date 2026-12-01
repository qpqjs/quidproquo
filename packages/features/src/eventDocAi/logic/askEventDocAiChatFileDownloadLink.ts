import { askRedactString, AskResponse } from '@qpqjs/core';

import { askEventDocAiChatFileDownloadUrl } from '../data/askEventDocAiChatFileDownloadUrl';
import type { EventDocAiChatFileDownloadResult } from '../models';
import { askEventDocAiChatFileResolve } from './askEventDocAiChatFileResolve';

/**
 * A short-lived link to one of a chat's files, for showing it in the chat. The link is only made for a file a
 * message in this chat carries. The caller has already been allowed to open the chat; the link is kept out of the
 * log.
 */
export function* askEventDocAiChatFileDownloadLink(docId: string, chatId: string, fileId: unknown): AskResponse<EventDocAiChatFileDownloadResult> {
  const file = yield* askEventDocAiChatFileResolve(docId, chatId, fileId);
  const url = yield* askEventDocAiChatFileDownloadUrl(docId, chatId, file.fileId, file.filename);

  yield* askRedactString(url);

  return { url };
}
