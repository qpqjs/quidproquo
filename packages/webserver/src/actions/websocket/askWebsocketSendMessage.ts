import { AskResponse, createActionRequester, StoryErrorTypeOf } from '@qpqjs/core';

import { WebsocketActionType } from './WebsocketActionType';

export const askWebsocketSendMessageBase = createActionRequester<void>()({
  actionType: WebsocketActionType.SendMessage,
  errorTypes: [
    'Throttled', // the websocket service is rate limiting sends
    'Disconnected', // the connection is gone, the message was not delivered
    'TooLarge', // the message is bigger than a websocket message may be, it was not delivered
  ],
  getPayload: (websocketApiName: string, connectionId: string, payload: unknown) => ({ websocketApiName, connectionId, payload }),
});

// Generic so callers can pin the message body shape at the call site.
function* askWebsocketSendMessageTyped<T>(
  websocketApiName: string,
  connectionId: string,
  payload: T,
): AskResponse<void, StoryErrorTypeOf<typeof askWebsocketSendMessageBase>> {
  return yield* askWebsocketSendMessageBase(websocketApiName, connectionId, payload);
}

/** Carries the base requester's `errorType` catalog so callers can match on it. */
export const askWebsocketSendMessage = Object.assign(askWebsocketSendMessageTyped, { errorType: askWebsocketSendMessageBase.errorType });
