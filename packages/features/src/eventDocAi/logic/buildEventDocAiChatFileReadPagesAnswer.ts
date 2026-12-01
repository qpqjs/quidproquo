import type { FileExtractTextResult, FileTextPage } from '@qpqjs/core';

import { EVENT_DOC_AI_CHAT_FILE_CONTENTS_NOTICE } from '../constants/eventDocAiChatFileContentsNotice';
import { EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS } from '../constants/eventDocAiChatFileToolLimits';
import type { EventDocAiAttachment } from '../models';
import { EventDocAiChatFileToolName } from '../models/EventDocAiChatFileToolName';
import { eventDocAiChatFileLabel } from './eventDocAiChatFileLabel';

const pageNumber = (value: unknown): number => Math.floor(typeof value === 'string' ? Number(value) : typeof value === 'number' ? value : NaN);

const pageBlock = (page: FileTextPage): string => {
  const { readMaxCharsPerPage } = EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS;

  if (!page.hasText) {
    return `<page number="${page.page}">\n[This page has no text to read. It is probably a scan or a picture.]\n</page>`;
  }

  const cut = page.text.length > readMaxCharsPerPage;
  const note = cut
    ? `\n[Only the first ${readMaxCharsPerPage} characters of this page are shown. Use \`${EventDocAiChatFileToolName.Grep}\` to find a part further down.]`
    : '';

  return `<page number="${page.page}">\n${cut ? page.text.slice(0, readMaxCharsPerPage) : page.text}${note}\n</page>`;
};

/**
 * The answer to reading pages of a chat file. The pages asked for are whatever a model sent, so they are read
 * loosely: "to" may be left out for one page, and a range past either end of the file is brought inside it. More
 * pages than one call may read answers the first of them and says how to get the rest.
 */
export const buildEventDocAiChatFileReadPagesAnswer = (
  file: EventDocAiAttachment,
  text: FileExtractTextResult,
  from: unknown,
  to: unknown,
): string => {
  const label = eventDocAiChatFileLabel(file);
  const { readMaxPages } = EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS;

  if (text.pageCount === 0) {
    return `${label} has nothing in it to read.`;
  }

  const askedFrom = pageNumber(from);
  const askedTo = to === undefined || to === null ? askedFrom : pageNumber(to);

  if (!Number.isFinite(askedFrom) || !Number.isFinite(askedTo) || askedFrom > text.pageCount || askedTo < 1 || askedTo < askedFrom) {
    return `${label} has pages 1 to ${text.pageCount}. Ask for pages in that range, with "from" no greater than "to".`;
  }

  const first = Math.max(1, askedFrom);
  const wantedLast = Math.min(text.pageCount, askedTo);
  const last = Math.min(wantedLast, first + readMaxPages - 1);
  const pages = text.pages.filter((page) => page.page >= first && page.page <= last);

  const heading = `Pages ${first} to ${last} of ${text.pageCount} of ${label}.`;
  const more =
    last < wantedLast
      ? `At most ${readMaxPages} pages are read at a time, so pages ${last + 1} to ${wantedLast} were left out. Ask for them next, or use \`${EventDocAiChatFileToolName.Grep}\` to find the part you need.`
      : '';

  return [heading, more, EVENT_DOC_AI_CHAT_FILE_CONTENTS_NOTICE, ...pages.map(pageBlock)].filter(Boolean).join('\n');
};
