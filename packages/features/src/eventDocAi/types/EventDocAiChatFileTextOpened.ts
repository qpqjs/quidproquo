import type { FileExtractTextResult } from '@qpqjs/core';

import type { EventDocAiAttachment } from '../models';

/**
 * A chat file opened for a tool to read as text: the file and its pages, or the sentence to answer the model with
 * when it cannot be read that way.
 */
export type EventDocAiChatFileTextOpened = { file: EventDocAiAttachment; text: FileExtractTextResult } | { refusal: string };
