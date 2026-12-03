---
title: askEventDocAiChatFile*
description: The backend stories behind a chat's own files (staging an upload, attaching files to a message, resolving a file id and making a download link).
---

# Chat files

The backend stories behind a chat's own files. A file belongs to one chat on one document. It is kept in that chat's folder on the chat blobs drive and is never one of the document's assets. See [defineEventDocAi](../../../config/features/event-doc-ai.md) for where it is stored and what is accepted.

These run inside the chat handlers, after the caller has been allowed to open the chat. `docId` must come from the trusted session context, never from the browser or the model. For the browser side, see [the chat request builders](./ask-event-doc-ai-chat-requests.md).

```typescript
import {
  askEventDocAiChatFileDownloadLink,
  askEventDocAiChatFilePagesLoad,
  askEventDocAiChatFileResolve,
  askEventDocAiChatFilesAttach,
  askEventDocAiChatFileStage,
} from '@qpqjs/features';
```

## askEventDocAiChatFileStage

Gives a file a place in a chat: saves its meta record and answers a link to upload it to. This is the handler behind the `ChatFileUpload` websocket method.

```typescript
function* askEventDocAiChatFileStage(
  docId: string,
  payload: EventDocAiChatFileUploadPayload,
): AskResponse<EventDocAiChatFileUploadResult>;
```

It fails with `Invalid` when the name is empty, the media type is not accepted, the size is zero or less, or the size is over 30 MB. It fails with `NotFound` when the chat does not exist on this document. Only the last part of a path is kept as the name, cut to 255 characters. The upload link works for 5 minutes. The uploaded bytes are not checked against what was described.

## askEventDocAiChatFilesAttach

Turns the file ids named on a send into the attachments the message will carry. [askEventDocAiProcessSend](./ask-event-doc-ai-process-send.md) runs it before saving the message.

```typescript
function* askEventDocAiChatFilesAttach(
  docId: string,
  chatId: string,
  refs: EventDocAiChatFileRef[],
): AskResponse<EventDocAiAttachment[]>;
```

It fails with `Invalid` for something that is not the shape of a file id, and with `NotFound` for an id that has no record in this chat or whose upload never finished. The name, media type and size come from the file's record. For a PDF or text file the text is read out here with `askEventDocAiChatFilePagesLoad`, which gives the attachment its page count. A file whose text cannot be read is still attached, without a page count. An image has no pages and is not read.

## askEventDocAiChatFilePagesLoad

The text of one of a chat's files, page by page. The first call reads it out of the file with [askFileExtractText](../../core/file/ask-file-extract-text.md), saves it beside the file as `pages.json`, and adds `pageCount` and `pagesWithoutText` to the file's meta record. Later calls answer what was saved.

```typescript
function* askEventDocAiChatFilePagesLoad(
  docId: string,
  chatId: string,
  fileId: string,
  mediaType: string,
): AskResponse<FileExtractTextResult>;
```

It does not check the file id, so resolve one you were given first (see below). When the file cannot be read it fails as [askFileExtractText](../../core/file/ask-file-extract-text.md) does, and nothing is saved. `isEventDocAiChatFileWithPages(mediaType)` says whether a file has pages: it is `false` for an image.

## askEventDocAiChatFileAdd

Adds a file to a chat from the server, for a tool that fetches one on the assistant's behalf.

```typescript
function* askEventDocAiChatFileAdd(
  docId: string,
  chatId: string,
  input: EventDocAiChatFileAddInput,
): AskResponse<EventDocAiAttachment>;
```

| Parameter | Type | Description |
| --- | --- | --- |
| `docId`, `chatId` | `string` | The chat to add to. Take both from the turn's own context ([askEventDocAiRead](./ask-event-doc-ai-context-read.md)), never from a model. |
| `input.filename` | `string` | The file's name. |
| `input.mediaType` | `string` | The same kinds are taken as for an upload: PDF, text and images. |
| `input.base64Data` | `string` | The file's bytes. Up to 30 MB. |
| `input.addedBy` | `string` | Who or what added it, recorded in the file's meta where an upload records the person. |
| `input.fileId` | `string` (optional) | Names the file's id. Adding the same id to the same chat again answers the file already there and writes nothing. |

The file becomes one of the chat's own, exactly as an uploaded one is: its bytes and `meta.json` go in the chat's folder, its text is read out for a page count, and a `file` row is added to the chat as the assistant's. So the file tools find it by the id answered, and the person sees it in the conversation and can download it. A kind or size an upload would refuse fails with `Invalid` before anything is written.

## askEventDocAiChatFileRegionResolve

Where one line of a chat's file sits on its page, for a tool that keeps where a value was read from.

```typescript
function* askEventDocAiChatFileRegionResolve(
  docId: string,
  chatId: string,
  fileId: unknown,
  lineRef: unknown,
): AskResponse<EventDocAiChatFileRegion | null>;
```

`readPages` leads each line of a PDF page with a short name in square brackets, `[page:line]`, and the system prompt tells the model to give that name when a tool asks where it read something. This turns the name back into `{ fileId, page, x, y, w, h, text }`: the box in fractions of the page from its top left, and what the line says. The file id and the name are whatever a model sent, so a file that is not in the chat, an image, or a line that does not exist answers `null` and never fails.

## askEventDocAiChatFileResolve

The way to reach a file by its id. It answers the file only when a message already sent in this chat carries it. Run any file id from a browser or a model through this before using it, including in your own tools.

```typescript
function* askEventDocAiChatFileResolve(
  docId: string,
  chatId: string,
  fileId: unknown,
): AskResponse<EventDocAiAttachment>;
```

It fails with `NotFound` for anything else, with the same message whether the value is not a file id or the chat has no such file. A file that was uploaded and never sent is not found.

## askEventDocAiChatFileDownloadLink

A link to one of a chat's files that works for 60 seconds. The file is resolved as above first, and the link is redacted from the logs. This is the handler behind the `ChatFileDownload` websocket method.

```typescript
function* askEventDocAiChatFileDownloadLink(
  docId: string,
  chatId: string,
  fileId: unknown,
): AskResponse<EventDocAiChatFileDownloadResult>;
```

## Storage helpers

These read and write the drive directly, under the collection's storage scope. They do not check that a file id is safe or that the file has been sent, so use the stories above for any id you were given.

| Function | Returns |
| --- | --- |
| `askEventDocAiChatFileMetaRead(docId, chatId, fileId)` | The file's `EventDocAiChatFileMeta`, or `null` when it cannot be read. |
| `askEventDocAiChatFileMetaWrite(docId, chatId, meta)` | Nothing. Saves the meta record. |
| `askEventDocAiChatFileExists(docId, chatId, fileId)` | Whether the file's bytes have been uploaded. |
| `askEventDocAiChatFileUploadUrl(docId, chatId, fileId, mediaType)` | A 5 minute upload link. The upload must send the same `Content-Type`. |
| `askEventDocAiChatFileDownloadUrl(docId, chatId, fileId)` | A 60 second download link. |
| `askEventDocAiChatFilePagesRead(docId, chatId, fileId)` | The saved `FileExtractTextResult`, or `null` when it cannot be read. |
| `askEventDocAiChatFilePagesWrite(docId, chatId, fileId, pages)` | Nothing. Saves the pages as `pages.json`. |
| `askEventDocAiChatFileTextExtract(docId, chatId, fileId, mediaType)` | The text read out of the uploaded bytes. Saves nothing. |

## Related

- [Chat request builders](./ask-event-doc-ai-chat-requests.md)
- [askEventDocAiProcessSend](./ask-event-doc-ai-process-send.md)
- [defineEventDocAi](../../../config/features/event-doc-ai.md)
