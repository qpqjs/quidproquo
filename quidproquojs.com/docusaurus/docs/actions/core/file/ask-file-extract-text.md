---
title: askFileExtractText
description: Read the text out of a file on a storage drive, page by page.
---

# askFileExtractText

Reads the text out of a file on a [storage drive](../../../config/core/storage-drive.md) and returns it page by page. A PDF answers its own pages. A text file (plain text, CSV, JSON, XML and other `text/*` types) has no pages, so it is cut into pages of 200 lines. Either way a caller can read a long file a part at a time. The file is not changed.

- **Action type:** `FileActionType.ExtractText`
- **On every Node runtime (AWS and the dev server):** one shared processor reads the file through the runtime's own [askFileReadBinaryContents](./ask-file-read-binary-contents.md) and does the reading itself, so the result is the same wherever the file is kept. PDFs are read with pdf.js, which is plain JavaScript and needs no native library.

```typescript
import { askFileExtractText } from '@qpqjs/core';

export function* askReadReport() {
  const { pageCount, pages } = yield* askFileExtractText('reports', 'q3/report.pdf', 'application/pdf');

  return pages.filter((page) => page.hasText).map((page) => page.text);
}
```

## Signature

```typescript
function* askFileExtractText(
  drive: string,
  filepath: string,
  mediaType: string,
  scope?: string,
): AskResponse<FileExtractTextResult>;
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `drive` | `string` | Name of the storage drive to read from. |
| `filepath` | `string` | Path of the file within the drive, forward-slash delimited. |
| `mediaType` | `string` | What the file is, for example `application/pdf` or `text/csv`. The file's name is not looked at, so a file stored without an extension reads the same. Anything after a `;` (a charset, say) is ignored. |
| `scope` | `string` | Optional storage-scope segment, as for [askFileReadBinaryContents](./ask-file-read-binary-contents.md). |

## Returns

`FileExtractTextResult`:

```typescript
type FileExtractTextResult = {
  pageCount: number;
  pages: FileTextPage[];
};

type FileTextPage = {
  page: number; // counted from 1
  text: string;
  hasText: boolean;
};
```

`hasText` is `false` for a page with nothing to read as text. In a PDF that usually means the page is a scan or a picture: this action reads the text a file holds and does not recognise text in images.

## Errors

| Error | Meaning |
| --- | --- |
| `askFileExtractText.errorType.FileNotFound` | No file exists at the given path. |
| `askFileExtractText.errorType.InvalidScope` | The `scope` is not a valid single path segment. |
| `askFileExtractText.errorType.Unsupported` | Text cannot be read from that media type (an image, an archive). The file is not read. |
| `askFileExtractText.errorType.Invalid` | The file is not what its media type says, is damaged, or is a PDF locked with a password. |
| `askFileExtractText.errorType.TooLarge` | The file is over 30 MB, or has more than 1,000 pages. It is refused whole, never read in part. |

## Notes

- A PDF is untrusted input. It is parsed with code generation switched off, nothing is drawn, and no fonts are loaded.
- Text in a PDF is read in the order the file holds it. A table usually comes out as its cells run together, and text in some non-Latin fonts can come out wrong, because the character maps those fonts need are not loaded.
- Only text a reader of the page could see is read. Text drawn past the edge of a page is left out.
- The result is worked out afresh on every call. A caller that will read the same file again should save the result beside the file.

## Related

- [askFileReadBinaryContents](./ask-file-read-binary-contents.md): the file's bytes as they are.
- [askFileReadTextContents](./ask-file-read-text-contents.md): a text file whole, as one string.
