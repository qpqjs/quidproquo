import type { FileTextPage } from '@qpqjs/core';

import { EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS } from '../constants/eventDocAiChatFileToolLimits';
import type { EventDocAiChatFileGrepResult } from '../types/EventDocAiChatFileGrepResult';

const snippetAround = (text: string, start: number, end: number): string => {
  const { grepSnippetRadius } = EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS;
  const from = Math.max(0, start - grepSnippetRadius);
  const to = Math.min(text.length, end + grepSnippetRadius);

  return `${from > 0 ? '...' : ''}${text.slice(from, to).replace(/\s+/g, ' ').trim()}${to < text.length ? '...' : ''}`;
};

/**
 * Searches a file's pages for a pattern, ignoring case, a page at a time. The pattern has already been checked. It
 * stops reading once it has read as much text as one search may, and stops counting at a set number of matches,
 * and says both in what it answers.
 */
export const searchEventDocAiChatFilePages = (pages: FileTextPage[], pattern: string): EventDocAiChatFileGrepResult => {
  const { grepMaxMatches, grepMaxCounted, grepMaxSearchedChars } = EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS;
  const result: EventDocAiChatFileGrepResult = { matches: [], total: 0, countCapped: false, lastPageSearched: 0 };
  let searchedChars = 0;

  for (const page of pages) {
    if (searchedChars >= grepMaxSearchedChars || result.countCapped) {
      break;
    }

    const regex = new RegExp(pattern, 'gi');
    let match = regex.exec(page.text);

    while (match && !result.countCapped) {
      if (match[0].length === 0) {
        // A pattern that can match nothing would otherwise never move on.
        regex.lastIndex++;
      } else {
        result.total++;
        result.countCapped = result.total >= grepMaxCounted;

        if (result.matches.length < grepMaxMatches) {
          result.matches.push({ page: page.page, snippet: snippetAround(page.text, match.index, match.index + match[0].length) });
        }
      }

      match = regex.exec(page.text);
    }

    searchedChars += page.text.length;
    result.lastPageSearched = page.page;
  }

  return result;
};
