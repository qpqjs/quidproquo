import type { AiFileDrivePart } from './AiMessage';
import type { AiToolMediaResponse } from './AiToolMediaResponse';
import { AiToolResponseType } from './AiToolResponseType';

/** A tool answer that shows the model these files, with optional words alongside them. */
export const buildAiToolMediaResponse = (files: AiFileDrivePart[], text?: string): AiToolMediaResponse => ({
  type: AiToolResponseType.Media,
  ...(text === undefined ? {} : { text }),
  files,
});
