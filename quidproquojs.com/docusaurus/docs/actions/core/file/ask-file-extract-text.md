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
  version: number; // FILE_EXTRACT_TEXT_VERSION, 1 today
  pageCount: number;
  pages: FileTextPage[];
};

type FileTextPage = {
  page: number; // counted from 1
  text: string; // the whole of the page's text
  hasText: boolean;
  w?: number; // the page's size, in points for a PDF
  h?: number;
  lines?: FileTextLine[]; // the same text a line at a time, with where each sits
};

type FileTextLine = {
  text: string;
  x: number; // all four are fractions of the page, 0 to 1
  y: number; // x and y are the box's top left, from the page's top left
  w: number;
  h: number;
};
```

A PDF page carries its size and its `lines`. A line's box is in fractions of the page, so to draw it over a page shown 800 pixels wide and 1131 high, multiply `x` and `w` by 800 and `y` and `h` by 1131. A line that runs across columns (two labels far apart, the cells of a table row) is cut at each wide gap, so each part has a box of its own. A text file has no layout: its pages carry `text` only.

What is filled in to a PDF form's fields is read too. A filled-in form keeps its answers in its fields and not in the page's text, so each filled-in field is added after the page's own text as a line of its own, `name: value`, with the field's box. An empty field, a hidden one and a password field are left out.

`version` says which shape of answer this is. Keep it with a saved answer, so a later change to what is read out of a file can tell an old answer from a new one.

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
- A line's box is the box around its text as the file says it was drawn. A page the file marks as turned on its side is not allowed for: its boxes are measured on the page before it is turned.
- The result is worked out afresh on every call. A caller that will read the same file again should save the result beside the file.

## Related

- [askFileReadBinaryContents](./ask-file-read-binary-contents.md): the file's bytes as they are.
- [askFileReadTextContents](./ask-file-read-text-contents.md): a text file whole, as one string.
