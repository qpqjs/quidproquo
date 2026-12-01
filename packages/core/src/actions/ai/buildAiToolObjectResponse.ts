import type { AiToolObjectResponse } from './AiToolObjectResponse';
import { AiToolResponseType } from './AiToolResponseType';

/** A tool answer that is an object or a list, handed to the model as its JSON. */
export const buildAiToolObjectResponse = <TObject extends object>(object: TObject): AiToolObjectResponse<TObject> => ({
  type: AiToolResponseType.Object,
  object,
});
