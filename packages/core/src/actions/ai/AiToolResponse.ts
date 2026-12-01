import type { AiToolMediaResponse } from './AiToolMediaResponse';
import type { AiToolObjectResponse } from './AiToolObjectResponse';
import type { AiToolTextResponse } from './AiToolTextResponse';

/**
 * What a tool's executor returns: an answer that says what kind it is, so the action processor knows how to hand it
 * to the model. A tool written before these existed returns a bare value, which is still handed over as it always
 * was (a string as words, anything else as its JSON).
 */
export type AiToolResponse = AiToolTextResponse | AiToolObjectResponse | AiToolMediaResponse;
