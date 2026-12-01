import type { AiMessage, AiUserMessagePart } from '@qpqjs/core';

import { eventDocAiChatFilePath } from '../../data/eventDocAiChatFilePath';
import type { EventDocAiChatMessage, EventDocAiMessageSegment } from '../../models';
import { EventDocAiChatFilePart } from '../../models/EventDocAiChatFilePart';
import { segmentsToText } from './segmentsToText';

const isFileSegment = (segment: EventDocAiMessageSegment): segment is Extract<EventDocAiMessageSegment, { type: 'file' }> => segment.type === 'file';

// History → AiMessages. Messages without attachments keep the flattened text form.
// File segments become drive-referenced AiFileParts (`{ drive, filepath, scope }`, no
// urls), the action processor resolves them to file contents at prompt time, so
// nothing sensitive or expiring is ever written to logs or session state. A chat's
// files are its own: each is read from the chat's folder on the chat blobs drive, by
// the document and chat the caller is in. `scope` is the collection's ambient storage
// scope (from the caller): a scoped collection stores its chats under it, so the
// model's file read must apply it too or the file is not found; undefined for
// unscoped collections.
export const chatMessagesToAiMessages = (
  messages: EventDocAiChatMessage[],
  chatBlobsDrive: string,
  docId: string,
  chatId: string,
  scope?: string,
): AiMessage[] =>
  messages.map((message) => {
    const fileSegments = message.segments.filter(isFileSegment);

    if (fileSegments.length === 0) {
      return { role: message.role, content: segmentsToText(message.segments) };
    }

    const content: AiUserMessagePart[] = [
      ...fileSegments.map(({ attachment }) => ({
        type: 'file' as const,
        drive: chatBlobsDrive,
        filepath: eventDocAiChatFilePath(docId, chatId, attachment.fileId, EventDocAiChatFilePart.Original),
        scope,
        mediaType: attachment.mediaType,
        filename: attachment.filename,
      })),
      {
        type: 'text' as const,
        text: segmentsToText(message.segments.filter((segment) => !isFileSegment(segment))),
      },
    ];

    return message.role === 'user' ? { role: 'user' as const, content } : { role: 'assistant' as const, content };
  });
