import { AiToolResponseType } from './AiToolResponseType';
import type { AiToolTextResponse } from './AiToolTextResponse';

/** A tool answer in words. */
export const buildAiToolTextResponse = (text: string): AiToolTextResponse => ({ type: AiToolResponseType.Text, text });
