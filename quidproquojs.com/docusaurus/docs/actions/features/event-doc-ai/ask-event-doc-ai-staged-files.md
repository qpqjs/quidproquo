---
title: Staging files for a chat message
description: Client stories for picking files for the next chat message, uploading them into the chat, and getting a link to a file already sent.
---

# Staging files for a chat message

The browser side of a chat's own files. A file the person picks is uploaded into the chat straight away and held in state as a staged file until the message is sent. The stories are on `sharedEventDocAiApi`; drawing the attach button and the file chips is left to each app.

```typescript
import { askEventDocAiSendMessage, askEventDocAiStageFiles } from '@qpqjs/features';

export function* askOnFilesPicked(files: File[]) {
  yield* askEventDocAiStageFiles(files);
}

export function* askOnComposerSubmit(text: string) {
  yield* askEventDocAiSendMessage(text);
}
```

## State

`EventDocAiState.stagedFiles` is an `EventDocAiStagedFile[]`, in the order the files were picked:

| Field | Type | Description |
| --- | --- | --- |
| `localId` | `string` | Made in the browser. Use it as the list key and to remove the file. |
| `fileId` | `string \| null` | The chat file's id, once the server has given it a place. |
| `filename`, `mediaType`, `size` | | What was picked. `size` is in bytes. |
| `status` | `EventDocAiStagedFileStatus` | `uploading`, `ready` or `refused`. |
| `error` | `string \| null` | Why a file was refused or its upload failed. |

Read it with `selectEventDocAiStagedFiles`. `selectEventDocAiIsStagingFiles` is true while any file is uploading, which is when to disable the send button. Opening another chat empties the list, because a staged file was uploaded into the chat that was open.

## askEventDocAiStageFile

```typescript
function* askEventDocAiStageFile(file: File): AskResponse<void>;
```

- A file that can never be taken (not a PDF, text file or image, empty, or over 30 MB) is added as `refused` at once. No chat is made and the server is not asked.
- With no chat open, a chat is made first with [askEventDocAiNewChat](./ask-event-doc-ai-new-chat.md).
- The file is added as `uploading`, a place is asked for with `askEventDocAiChatFileUploadRequest`, and the bytes are `PUT` there. It then becomes `ready` with its `fileId`, or `refused` with the reason.
- A browser often gives no type for `.md`, `.csv`, `.txt` and `.json` files, so the type is read from the name when it is missing.
- There is no upload progress, only the three statuses.

## askEventDocAiStageFiles

```typescript
function* askEventDocAiStageFiles(files: File[]): AskResponse<void>;
```

Stages several picked files with [askEventDocAiStageFile](#askeventdocaistagefile), one after another. With no chat open, the first file makes the chat and the rest go into it. Staging them all at once would make a chat for each, so use this when more than one file is picked.

## askEventDocAiUnstageFile

```typescript
function* askEventDocAiUnstageFile(localId: string): AskResponse<void>;
```

Takes a file off the message being written. What was uploaded stays in the chat's folder, unused.

## askEventDocAiFileLinkFetch

```typescript
function* askEventDocAiFileLinkFetch(fileId: string): AskResponse<string | null>;
```

A link to a file a message in the open chat carries, for showing or downloading it. The link works for 60 seconds, so ask for it when it is needed and do not keep it. Answers `null` with no chat open or when the request fails, in which case the reason is put in the chat's error.

## State setters

The stories on this page and [askEventDocAiSendMessage](./ask-event-doc-ai-send-message.md) change `stagedFiles` through these. Each returns `AskResponse<void>`.

| Setter | Effect | State change |
| --- | --- | --- |
| `askEventDocAiAddStagedFile(file)` | `EventDocAiEffect.AddStagedFile` | Adds the file to the end of the list. |
| `askEventDocAiUpdateStagedFile(localId, changes)` | `EventDocAiEffect.UpdateStagedFile` | Merges `changes` (a `Partial<EventDocAiStagedFile>`) into the file with that `localId`. A file no longer staged is left alone. |
| `askEventDocAiRemoveStagedFile(localId)` | `EventDocAiEffect.RemoveStagedFile` | Takes that file out of the list. |
| `askEventDocAiSetStagedFiles(files)` | `EventDocAiEffect.SetStagedFiles` | Replaces the list. |

## Related

- [askEventDocAiSendMessage](./ask-event-doc-ai-send-message.md)
- [Chat request builders](./ask-event-doc-ai-chat-requests.md)
- [Chat files](./ask-event-doc-ai-chat-files.md): the backend stories.
