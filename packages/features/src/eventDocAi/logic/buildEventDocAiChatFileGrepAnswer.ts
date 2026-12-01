import type { FileExtractTextResult } from '@qpqjs/core';

import { EVENT_DOC_AI_CHAT_FILE_CONTENTS_NOTICE } from '../constants/eventDocAiChatFileContentsNotice';
import type { EventDocAiAttachment } from '../models';
import { EventDocAiChatFileToolName } from '../models/EventDocAiChatFileToolName';
import { eventDocAiChatFileLabel } from './eventDocAiChatFileLabel';
import { searchEventDocAiChatFilePages } from './searchEventDocAiChatFilePages';

/**
 * The answer to a search of a chat file: the pages that match, with the text around each match. It says when there
 * were more matches than it shows and when it did not get to the end of the file, and what to do about either.
 */
export const buildEventDocAiChatFileGrepAnswer = (file: EventDocAiAttachment, text: FileExtractTextResult, pattern: string): string => {
  const label = eventDocAiChatFileLabel(file);
  const { matches, total, countCapped, lastPageSearched } = searchEventDocAiChatFilePages(text.pages, pattern);
  const stoppedEarly = lastPageSearched < text.pageCount;
  const pagesWithoutText = text.pages.filter((page) => !page.hasText).length;

  const notes = [
    stoppedEarly ? `Only pages 1 to ${lastPageSearched} of ${text.pageCount} were searched. Use a more exact pattern to search further.` : '',
    pagesWithoutText > 0
      ? `${pagesWithoutText} of its ${text.pageCount} pages have no text to search, which usually means they are scans or pictures.`
      : '',
  ].filter(Boolean);

  if (matches.length === 0) {
    return [`No matches for that pattern in ${label}.`, ...notes].join('\n');
  }

  const count = `${countCapped ? 'at least ' : ''}${total}`;
  const heading =
    total > matches.length
      ? `Showing the first ${matches.length} of ${count} matches in ${label}. Use a more exact pattern to see fewer, or \`${EventDocAiChatFileToolName.ReadPages}\` to read a page in full.`
      : `${total} ${total === 1 ? 'match' : 'matches'} in ${label}.`;

  return [heading, ...notes, EVENT_DOC_AI_CHAT_FILE_CONTENTS_NOTICE, ...matches.map(({ page, snippet }) => `Page ${page}: ${snippet}`)].join('\n');
};
