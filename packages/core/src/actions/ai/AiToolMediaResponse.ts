import type { AiFileDrivePart } from './AiMessage';
import type { AiToolResponseType } from './AiToolResponseType';

/**
 * A tool's answer that shows the model one or more files: an image to look at, a page of a document. The files are
 * named by where they are on a storage drive and never carried as bytes, so the answer stays small wherever it is
 * logged, streamed or saved. The action processor reads each file when it hands the answer to the model. Build it
 * with buildAiToolMediaResponse.
 */
export type AiToolMediaResponse = {
  type: AiToolResponseType.Media;
  // Words given to the model alongside the files, such as what they are.
  text?: string;
  files: AiFileDrivePart[];
};
