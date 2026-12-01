import type { AiMessage, AiUserMessagePart } from '@qpqjs/core';

import type { EventDocAiChatMessage, EventDocAiMessageSegment } from '../../models';
import { buildEventDocAiAttachmentsBlock } from './buildEventDocAiAttachmentsBlock';
import { segmentsToText } from './segmentsToText';

const isFileSegment = (segment: EventDocAiMessageSegment): segment is Extract<EventDocAiMessageSegment, { type: 'file' }> => segment.type === 'file';

// History → AiMessages. Messages without attachments keep the flattened text form.
// A message's files never go to the model themselves. They become one attachments
// block, a text part of its own ahead of the message's words, naming each file by
// id; the model reads a file with its tools. The block is built from the saved file
// rows alone, so a message reads the same on every turn and the prompt cache holds.
export const chatMessagesToAiMessages = (messages: EventDocAiChatMessage[]): AiMessage[] =>
  messages.map((message) => {
    const fileSegments = message.segments.filter(isFileSegment);

    if (fileSegments.length === 0) {
      return { role: message.role, content: segmentsToText(message.segments) };
    }

    const content: AiUserMessagePart[] = [
      { type: 'text' as const, text: buildEventDocAiAttachmentsBlock(fileSegments.map(({ attachment }) => attachment)) },
      {
        type: 'text' as const,
        text: segmentsToText(message.segments.filter((segment) => !isFileSegment(segment))),
      },
    ];

    return message.role === 'user' ? { role: 'user' as const, content } : { role: 'assistant' as const, content };
  });
