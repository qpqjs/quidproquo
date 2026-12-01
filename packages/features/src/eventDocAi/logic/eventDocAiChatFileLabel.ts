import type { EventDocAiAttachment } from '../models';

/** How a chat file is named in a tool's answer: its name and the id it is read by. */
export const eventDocAiChatFileLabel = (file: EventDocAiAttachment): string => `"${file.filename}" (id ${file.fileId})`;
