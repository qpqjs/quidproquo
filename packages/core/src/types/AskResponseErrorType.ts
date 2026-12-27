import { ActionErrorType } from './ActionErrors';
import { AskResponse } from './StorySession';

/** The error types a running story can fail with, or `string` when they are not known. */
export type AskResponseErrorType<TResponse extends AskResponse<any>> =
  TResponse extends Generator<infer TAction, any, any> ? ActionErrorType<TAction> : never;
