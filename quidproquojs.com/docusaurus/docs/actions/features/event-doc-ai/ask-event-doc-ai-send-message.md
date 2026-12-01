---
title: askEventDocAiSendMessage
description: Client story — send a chat message and stream the assistant's reply into UI state, creating a chat implicitly if none is active.
---

# askEventDocAiSendMessage

Client-side story that sends a user message and drives the streamed reply into UI state. If no chat is active it creates one implicitly via [askEventDocAiNewChat](./ask-event-doc-ai-new-chat.md). It optimistically appends the user message, flips the "sending" flag, and issues [askEventDocAiChatSendRequest](./ask-event-doc-ai-chat-requests.md) — the assistant's reply streams in through `askEventDocAiAppendStreamChunk` dispatches while the request is in flight, and the finalized message is dispatched by the backend before the request resolves.

The primary entry point a chat composer calls. One of the client stories exposed as `sharedEventDocAiApi`.

- Built from [askCatch](../../core/system/ask-catch.md), [askStateRead](../../core/state/ask-state-read.md), [askEventDocAiNewChat](./ask-event-doc-ai-new-chat.md), [askEventDocAiChatSendRequest](./ask-event-doc-ai-chat-requests.md), and the `askEventDocAiAppendChatMessage` / `askEventDocAiClearStream` / `askEventDocAiSetSending` / `askEventDocAiSetError` UI actions.

```typescript
import { askEventDocAiSendMessage } from '@qpqjs/features';

export function* askOnComposerSubmit(text: string) {
  yield* askEventDocAiSendMessage(text);
}
```

## Signature

```typescript
function* askEventDocAiSendMessage(
  message: string,
): AskResponse<void>;
```

## Parameters

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `message` | `string` | – | The user's message text. |

## Returns

`void`. Behaviour:

- Sends the files staged for the message with [askEventDocAiStageFile](./ask-event-doc-ai-staged-files.md): the ones that finished uploading go as `attachments: [{ fileId }]` and show on the message, a refused one is left out. While a file is still uploading nothing is sent and an error says so. The staged list is emptied as the message goes and put back if the send fails.
- Reads `activeChatId` from state ([askStateRead](../../core/state/ask-state-read.md)); if there is none, creates a chat with [askEventDocAiNewChat](./ask-event-doc-ai-new-chat.md) and aborts silently if creation fails.
- Clears any prior error, optimistically appends the user message, clears the stream buffer, and sets the sending flag.
- Issues [askEventDocAiChatSendRequest](./ask-event-doc-ai-chat-requests.md); the reply streams in via UI dispatches during the request. On failure the error text is dispatched via `askEventDocAiSetError`. The sending flag and stream buffer are cleared afterwards.

## Related

- [askEventDocAiChatSendRequest](./ask-event-doc-ai-chat-requests.md) — the request it issues.
- [askEventDocAiProcessSend](./ask-event-doc-ai-process-send.md) — the backend turn that produces the streamed reply.
- [askEventDocAiNewChat](./ask-event-doc-ai-new-chat.md) — created implicitly when no chat is active.
- [askEventDocAiLoadChats](./ask-event-doc-ai-load-chats.md) / [askEventDocAiSelectChat](./ask-event-doc-ai-select-chat.md) — the sibling client stories.
- [defineEventDocAi](../../../config/features/event-doc-ai.md) — the feature these chats belong to.
