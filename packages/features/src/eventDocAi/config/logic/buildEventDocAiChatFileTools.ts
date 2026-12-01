import type { AiToolDefinition } from '@qpqjs/core';

import { eventDocAiChatFileToolFunctionName } from '../../constants/eventDocAiChatFileToolFunctionName';
import { EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS } from '../../constants/eventDocAiChatFileToolLimits';
import { EventDocAiChatFileToolName } from '../../models/EventDocAiChatFileToolName';

const fileId = { type: 'string', description: 'The id of the file, from an <attachments> block in this conversation.' };

/** The tools every chat of a collection is given so the model can read the files attached to the chat. */
export const buildEventDocAiChatFileTools = (storeName: string): AiToolDefinition[] => [
  {
    name: EventDocAiChatFileToolName.Grep,
    description: `Searches the text of a document attached to this chat, ignoring case, and answers the pages that match with the text around each match. At most ${EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS.grepMaxMatches} matches are shown. Use it to find where something is in a long document before reading pages.`,
    executor: eventDocAiChatFileToolFunctionName(storeName, EventDocAiChatFileToolName.Grep),
    inputSchema: {
      type: 'object',
      properties: {
        fileId,
        pattern: { type: 'string', description: 'What to search for: plain words, or a simple regular expression.' },
      },
      required: ['fileId', 'pattern'],
    },
  },
  {
    name: EventDocAiChatFileToolName.ReadPages,
    description: `Reads pages of a document attached to this chat and answers their text. At most ${EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS.readMaxPages} pages are read at a time.`,
    executor: eventDocAiChatFileToolFunctionName(storeName, EventDocAiChatFileToolName.ReadPages),
    inputSchema: {
      type: 'object',
      properties: {
        fileId,
        from: { type: 'number', description: 'The first page to read, counted from 1.' },
        to: { type: 'number', description: 'The last page to read. Leave out to read one page.' },
      },
      required: ['fileId', 'from'],
    },
  },
  {
    name: EventDocAiChatFileToolName.ViewImage,
    description: 'Shows you an image attached to this chat, so you can see what is in it.',
    executor: eventDocAiChatFileToolFunctionName(storeName, EventDocAiChatFileToolName.ViewImage),
    inputSchema: { type: 'object', properties: { fileId }, required: ['fileId'] },
  },
  {
    name: EventDocAiChatFileToolName.ReadWholeFile,
    description: `LAST RESORT. Hands you a whole document attached to this chat as it is, layout and pictures included. It is slow and uses a great deal of the conversation, so use ${EventDocAiChatFileToolName.ReadPages} and ${EventDocAiChatFileToolName.Grep} first, and use this only when their text is not enough: when how the document looks matters, or its pages have no text. At most once for a file. Documents of up to ${EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS.wholeFileMaxPages} pages.`,
    executor: eventDocAiChatFileToolFunctionName(storeName, EventDocAiChatFileToolName.ReadWholeFile),
    inputSchema: { type: 'object', properties: { fileId }, required: ['fileId'] },
  },
];
