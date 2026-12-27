import { AskResponseErrorType } from './AskResponseErrorType';
import { AskResponse } from './StorySession';

/**
 * The error types a story or action requester can fail with: `StoryErrorTypeOf<typeof askFileDelete>`.
 * Use it to pass them on from a story with a declared return type.
 */
// any[]: a story's own argument tuple is not assignable to unknown[]
export type StoryErrorTypeOf<TStory extends (...args: any[]) => AskResponse<any>> = AskResponseErrorType<ReturnType<TStory>>;
