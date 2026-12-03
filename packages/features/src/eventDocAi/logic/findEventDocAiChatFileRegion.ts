import type { FileExtractTextResult, Nullable } from '@qpqjs/core';

import type { EventDocAiChatFileRegion } from '../models';
import { parseEventDocAiChatFileLineRef } from './parseEventDocAiChatFileLineRef';

/**
 * Where the line a model named sits, from a file's saved pages, or null when there is no such line: the name is not
 * one, the page or line does not exist, or the file has no layout to place a line in.
 */
export const findEventDocAiChatFileRegion = (fileId: string, text: FileExtractTextResult, ref: unknown): Nullable<EventDocAiChatFileRegion> => {
  const named = parseEventDocAiChatFileLineRef(ref);
  const page = named ? text.pages.find((candidate) => candidate.page === named.page) : undefined;
  const line = named ? page?.lines?.[named.line - 1] : undefined;

  return named && line ? { fileId, page: named.page, x: line.x, y: line.y, w: line.w, h: line.h, text: line.text } : null;
};
