import { MatchStoryResult, QpqFunctionRuntime, StorySession } from '@qpqjs/core';
import { UserDirectoryEmailSendEvent } from '@qpqjs/webserver';

/**
 * What the dev server hands the runtime when a user directory has a code to email. Deployed, the
 * user pool calls a lambda that already knows its send function; locally one process serves every
 * directory, so the function travels with the message.
 */
export type UserDirectoryEmailMessageWithSession = {
  storySession: StorySession;

  record: UserDirectoryEmailSendEvent;
  runtime: QpqFunctionRuntime;
};

/** What the runtime is called with: the one message to process. */
export type EventInput = [UserDirectoryEmailMessageWithSession];

/** Nothing is handed back; a failed send is thrown. */
export type EventOutput = void;

/** One email to send. */
export type InternalEventRecord = UserDirectoryEmailSendEvent;

/** The send function returns nothing; it throws when the email could not be sent. */
export type InternalEventOutput = void;

/** The result of matching the message to its send function. */
export type MatchResult = MatchStoryResult<{}, any>;
