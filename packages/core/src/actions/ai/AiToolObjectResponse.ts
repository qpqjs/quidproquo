import type { AiToolResponseType } from './AiToolResponseType';

/**
 * A tool's answer as an object or a list, which the model is handed as its JSON. Build it with
 * buildAiToolObjectResponse.
 */
export type AiToolObjectResponse<TObject extends object = object> = {
  type: AiToolResponseType.Object;
  object: TObject;
};
