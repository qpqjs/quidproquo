import { createActionRequester } from '../../logic/actions/createActionRequester';
import { CrossModuleMessage } from '../../types';
import { StoryErrorTypeOf } from '../../types/StoryErrorTypeOf';
import { AskResponse } from '../../types/StorySession';
import { EventBusActionType } from './EventBusActionType';

export type EventBusMessage<T> = CrossModuleMessage<T> & {
  /** FIFO event buses only: message group for ordering. Defaults to the event bus name (global ordering). */
  groupId?: string;

  /** FIFO event buses only: dedup id (5-min SNS window). Defaults to a generated uuid (no dedup). */
  deduplicationId?: string;
};

export type EventBusSendMessageOptions<T> = {
  eventBusName: string;
  eventBusMessages: EventBusMessage<T>[];
};

export const askEventBusSendMessagesBase = createActionRequester<void>()({
  actionType: EventBusActionType.SendMessage,
  errorTypes: [
    'AccessDenied', // caller lacks permission to publish to the topic
    'TopicNotFound', // the bus's topic does not exist
    'Throttled', // the bus is throttling or failed internally; transient
  ],
  getPayload: (eventBusSendMessageOptions: EventBusSendMessageOptions<unknown>) => eventBusSendMessageOptions,
});

// Generic so callers can pin the message body shape at the call site.
function* askEventBusSendMessagesTyped<T>(
  eventBusSendMessageOptions: EventBusSendMessageOptions<T>,
): AskResponse<void, StoryErrorTypeOf<typeof askEventBusSendMessagesBase>> {
  return yield* askEventBusSendMessagesBase(eventBusSendMessageOptions as EventBusSendMessageOptions<unknown>);
}

/** Carries the base requester's `errorType` catalog so callers can match on it. */
export const askEventBusSendMessages = Object.assign(askEventBusSendMessagesTyped, { errorType: askEventBusSendMessagesBase.errorType });
