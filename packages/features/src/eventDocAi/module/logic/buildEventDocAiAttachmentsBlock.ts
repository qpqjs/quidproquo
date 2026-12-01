import type { EventDocAiAttachment } from '../../models';
import { formatEventDocAiFileSize } from './formatEventDocAiFileSize';

// A file's name is whatever its uploader called it, so it is escaped before it sits in an attribute: a name cannot
// close the tag and write a block of its own.
const escapeAttribute = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\s+/g, ' ');

const fileLine = ({ fileId, filename, mediaType, size, pageCount }: EventDocAiAttachment): string => {
  const pages = pageCount === undefined ? '' : ` pages="${pageCount}"`;

  return `  <file id="${escapeAttribute(fileId)}" name="${escapeAttribute(filename)}" type="${escapeAttribute(mediaType)}"${pages} size="${formatEventDocAiFileSize(size)}" />`;
};

/**
 * What the model is told about the files on a message: each one's id, name, kind, pages and size, and none of its
 * contents. The model reads a file with its tools, by the id given here. Built from the message's saved file rows
 * alone, so it reads the same on every turn.
 */
export const buildEventDocAiAttachmentsBlock = (attachments: EventDocAiAttachment[]): string =>
  ['<attachments>', ...attachments.map(fileLine), '</attachments>'].join('\n');
