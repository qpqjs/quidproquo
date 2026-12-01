import type { AiToolResponse } from './AiToolResponse';
import { AiToolResponseType } from './AiToolResponseType';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const isDriveFile = (value: unknown): boolean =>
  isRecord(value) &&
  value.type === 'file' &&
  typeof value.drive === 'string' &&
  typeof value.filepath === 'string' &&
  typeof value.mediaType === 'string';

/**
 * Whether what a tool returned is one of the typed answers. A tool returns whatever its executor chose to, so
 * every part is checked, and only a well formed answer is treated as one: anything else is handed to the model as
 * the bare value it is, and no file is read for it.
 */
export const isAiToolResponse = (output: unknown): output is AiToolResponse => {
  if (!isRecord(output)) {
    return false;
  }

  switch (output.type) {
    case AiToolResponseType.Text:
      return typeof output.text === 'string';

    case AiToolResponseType.Object:
      return typeof output.object === 'object' && output.object !== null;

    case AiToolResponseType.Media:
      return (output.text === undefined || typeof output.text === 'string') && Array.isArray(output.files) && output.files.every(isDriveFile);

    default:
      return false;
  }
};
