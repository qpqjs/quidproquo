import type { EventDocAiAttachment } from '../models';

/** A chat file found for a tool by its id, or the sentence to answer the model with when it is not part of the chat. */
export type EventDocAiChatFileOpened = { file: EventDocAiAttachment } | { refusal: string };
