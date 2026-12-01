---
title: askFileCopyPdfPages
description: Copy a run of pages out of a PDF on a storage drive into a new PDF on the same drive.
---

# askFileCopyPdfPages

Copies a run of pages out of a PDF on a [storage drive](../../../config/core/storage-drive.md) into a new PDF on the same drive. The pages are copied as they are, with their layout, pictures and text. Nothing is drawn, and the PDF they come from is not changed.

- **Action type:** `FileActionType.CopyPdfPages`
- **On every Node runtime (AWS and the dev server):** one shared processor reads the PDF through the runtime's own [askFileReadBinaryContents](./ask-file-read-binary-contents.md), copies the pages with pdf.js, and writes the new PDF through the runtime's own [askFileWriteBinaryContents](./ask-file-write-binary-contents.md). So the result is the same for a bucket in the cloud and a folder on disk.

```typescript
import { askFileCopyPdfPages } from '@qpqjs/core';

export function* askKeepFirstTwoPages(filepath: string) {
  const made = yield* askFileCopyPdfPages('documents', filepath, `${filepath}.first-two.pdf`, 1, 2);

  return made.size;
}
```

## Signature

```typescript
function* askFileCopyPdfPages(
  drive: string,
  filepath: string,
  targetFilepath: string,
  fromPage: number,
  toPage: number,
  scope?: string,
): AskResponse<FileCopyPdfPagesResult>;
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `drive` | `string` | The storage drive the PDF is on. The new PDF is written to the same drive. |
| `filepath` | `string` | The PDF to copy pages from. |
| `targetFilepath` | `string` | Where to write the new PDF. An existing file there is replaced. |
| `fromPage` | `number` | The first page to copy, counted from 1. |
| `toPage` | `number` | The last page to copy. It is included. |
| `scope` | `string` | Optional storage-scope segment, applied to both paths. |

## Returns

`FileCopyPdfPagesResult`:

| Field | Type | Description |
| --- | --- | --- |
| `pageCount` | `number` | How many pages the new PDF has. |
| `sourcePageCount` | `number` | How many pages the PDF they were copied from has. |
| `size` | `number` | The size of the new PDF, in bytes. |

## Errors

| Error | When |
| --- | --- |
| `FileCopyPdfPagesErrorTypeEnum.FileNotFound` | There is no file at `filepath`. |
| `FileCopyPdfPagesErrorTypeEnum.InvalidScope` | The `scope` is not a valid single path segment. |
| `FileCopyPdfPagesErrorTypeEnum.Invalid` | The file is not a readable PDF, is damaged, or is locked with a password. |
| `FileCopyPdfPagesErrorTypeEnum.OutOfRange` | The pages asked for are not pages the PDF has, or are not a run of whole pages. |
| `FileCopyPdfPagesErrorTypeEnum.TooLarge` | The PDF is over 30 MB, or more than 100 pages were asked for. |

Any other failure of the read or the write is passed on as it came.

## Notes

- A copied page keeps what it needs from the rest of the PDF (fonts, pictures), so a one page copy of a heavily designed document can be bigger than its share of the whole.
- Nothing is written when the copy fails.

## Related

- [askFileExtractText](./ask-file-extract-text.md): the text of a file, page by page.
- [defineStorageDrive](../../../config/core/storage-drive.md)
