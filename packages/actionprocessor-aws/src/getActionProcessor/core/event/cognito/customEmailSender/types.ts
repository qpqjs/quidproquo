import { MatchStoryResult } from '@qpqjs/core';
import { UserDirectoryEmailSendEvent } from '@qpqjs/webserver';

import { Context, CustomEmailSenderTriggerEvent } from 'aws-lambda';

/** What the lambda is called with: the user pool's email sender event and the lambda context. */
export type EventInput = [CustomEmailSenderTriggerEvent, Context];

/** What the lambda hands back to the user pool: the event it was given. */
export type EventOutput = CustomEmailSenderTriggerEvent;

/** One email to send, with the code already decrypted. */
export type InternalEventRecord = UserDirectoryEmailSendEvent;

/** The send function returns nothing; it throws when the email could not be sent. */
export type InternalEventOutput = void;

/** The result of matching the event to the directory's send function. It carries no options or config. */
export type MatchResult = MatchStoryResult<{}, {}>;
