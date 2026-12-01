import type { AiToolResponseType } from './AiToolResponseType';

/** A tool's answer in words. Build it with buildAiToolTextResponse. */
export type AiToolTextResponse = {
  type: AiToolResponseType.Text;
  text: string;
};
