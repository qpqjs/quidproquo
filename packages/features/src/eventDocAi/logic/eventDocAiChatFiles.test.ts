import {
  AskResponse,
  ConfigActionType,
  DateActionType,
  FileActionType,
  GuidActionType,
  KeyValueStoreActionType,
  LogActionType,
  UserDirectoryActionType,
} from '@qpqjs/core';
import { runStory, throwsError } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { EVENT_DOC_USER_DIRECTORY_GLOBAL } from '../../eventDoc';
import { EVENT_DOC_AI_CHAT_FILE_LIMITS } from '../constants/eventDocAiChatFileLimits';
import {
  EVENT_DOC_AI_CHAT_FILE_DOWNLOAD_URL_EXPIRY_MS,
  EVENT_DOC_AI_CHAT_FILE_UPLOAD_URL_EXPIRY_MS,
} from '../constants/eventDocAiChatFileUrlExpiryMs';
import {
  EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL,
  EVENT_DOC_AI_CHAT_LIST_STORE_GLOBAL,
  EVENT_DOC_AI_CHAT_ROWS_STORE_GLOBAL,
} from '../constants/eventDocAiGlobalNames';
import { EventDocAiChatRowKind } from '../models/EventDocAiChatRowKind';
import { askEventDocAiChatFileAdd } from './askEventDocAiChatFileAdd';
import { askEventDocAiChatFileDownloadLink } from './askEventDocAiChatFileDownloadLink';
import { askEventDocAiChatFilePagesLoad } from './askEventDocAiChatFilePagesLoad';
import { askEventDocAiChatFileResolve } from './askEventDocAiChatFileResolve';
import { askEventDocAiChatFilesAttach } from './askEventDocAiChatFilesAttach';
import { askEventDocAiChatFileStage } from './askEventDocAiChatFileStage';
import { isEventDocAiChatFileId } from './isEventDocAiChatFileId';

const DOC = 'doc-1';
const CHAT = 'chat-1';
const upload = { chatId: CHAT, filename: 'report.pdf', mediaType: 'application/pdf', size: 2048 };

// A stand-in for the chat list, the chat rows and the chat blobs drive. A file's bytes are only there once a test
// says they were uploaded, as on the real drive, where asking for a link uploads nothing.
const createChatFiles = () => {
  const jsonFiles = new Map<string, object>();
  const uploadedPaths = new Set<string>();
  const chats = [{ docId: DOC, chatId: CHAT }];
  const rows: { pk: string; sk: string; kind: string; attachment?: object }[] = [];
  const uploadLinks: { filepath: string; expirationMs: number; contentType?: string }[] = [];
  const downloadLinks: { filepath: string; expirationMs: number; downloadFilename?: string }[] = [];
  const redacted: string[] = [];
  const extracted: { filepath: string; mediaType: string }[] = [];
  // What reading the text out of any file answers; a test sets an error name to make it fail.
  const extraction: { pages: { page: number; text: string; hasText: boolean }[]; error?: string } = {
    pages: [
      { page: 1, text: 'Revenue rose.', hasText: true },
      { page: 2, text: '', hasText: false },
      { page: 3, text: 'Costs fell.', hasText: true },
    ],
  };
  const writtenBytes: { filepath: string; mimetype?: string; base64Data: string }[] = [];
  let minted = 0;
  let sortable = 0;

  const globals: Record<string, unknown> = {
    [EVENT_DOC_AI_CHAT_BLOBS_DRIVE_GLOBAL]: 'chat-blobs',
    [EVENT_DOC_AI_CHAT_LIST_STORE_GLOBAL]: 'chat-list',
    [EVENT_DOC_AI_CHAT_ROWS_STORE_GLOBAL]: 'chat-rows',
    [EVENT_DOC_USER_DIRECTORY_GLOBAL]: 'users',
  };

  const mocks = {
    [ConfigActionType.GetGlobal]: (action: { payload: { globalName: string } }) => globals[action.payload.globalName] ?? '',
    [UserDirectoryActionType.ReadAccessToken]: { userId: 'user-7', username: 'ada' },
    [GuidActionType.New]: () => `file-${++minted}`,
    [DateActionType.Now]: '2026-12-01T00:00:00.000Z',
    [KeyValueStoreActionType.Query]: (action: { payload: { keyValueStoreName: string; keyCondition: unknown } }) => {
      const asked = JSON.stringify(action.payload.keyCondition);
      const items =
        action.payload.keyValueStoreName === 'chat-list'
          ? chats.filter((chat) => asked.includes(`"${chat.docId}"`) && asked.includes(`"${chat.chatId}"`))
          : rows.filter((row) => asked.includes(`"${row.pk}"`));

      return { items, nextPageKey: undefined };
    },
    [FileActionType.WriteObjectJson]: (action: { payload: { filepath: string; data: object } }) => {
      jsonFiles.set(action.payload.filepath, action.payload.data);
    },
    [FileActionType.ReadObjectJson]: (action: { payload: { filepath: string } }) =>
      jsonFiles.get(action.payload.filepath) ?? throwsError('FileNotFound', 'no such file'),
    [FileActionType.ExtractText]: (action: { payload: { filepath: string; mediaType: string } }) => {
      extracted.push({ filepath: action.payload.filepath, mediaType: action.payload.mediaType });

      return extraction.error ? throwsError(extraction.error, 'cannot read it') : { pageCount: extraction.pages.length, pages: extraction.pages };
    },
    [FileActionType.WriteBinaryContents]: (action: { payload: { filepath: string; data: { base64Data: string; mimetype?: string } } }) => {
      uploadedPaths.add(action.payload.filepath);
      writtenBytes.push({ filepath: action.payload.filepath, mimetype: action.payload.data.mimetype, base64Data: action.payload.data.base64Data });
    },
    [GuidActionType.NewSortableMany]: (action: { payload: { count: number } }) =>
      Array.from({ length: action.payload.count }, () => `row-${String(sortable++).padStart(5, '0')}`),
    [KeyValueStoreActionType.UpsertMany]: (action: { payload: { items: { pk: string; sk: string; kind: string; attachment?: object }[] } }) => {
      rows.push(...action.payload.items);
    },
    [FileActionType.Exists]: (action: { payload: { filepath: string } }) => uploadedPaths.has(action.payload.filepath),
    [FileActionType.GenerateTemporaryUploadSecureUrl]: (action: { payload: { filepath: string; expirationMs: number; contentType?: string } }) => {
      uploadLinks.push({
        filepath: action.payload.filepath,
        expirationMs: action.payload.expirationMs,
        contentType: action.payload.contentType,
      });
      return `https://files.example/put/${action.payload.filepath}`;
    },
    [FileActionType.GenerateTemporarySecureUrl]: (action: { payload: { filepath: string; expirationMs: number; downloadFilename?: string } }) => {
      downloadLinks.push({
        filepath: action.payload.filepath,
        expirationMs: action.payload.expirationMs,
        downloadFilename: action.payload.downloadFilename,
      });
      return `https://files.example/get/${action.payload.filepath}?signature=abc`;
    },
    [LogActionType.RedactString]: (action: { payload: { value: string } }) => {
      redacted.push(action.payload.value);
    },
  };

  const run = <T>(story: AskResponse<T>): T => runStory(story, mocks) as T;
  // The browser PUT the bytes.
  const finishUpload = (fileId: string, chatId = CHAT) => uploadedPaths.add(`${DOC}/${chatId}/files/${fileId}/original.bin`);
  // A message naming the file was sent in the chat.
  const sendFile = (attachment: { fileId: string; filename?: string }, chatId = CHAT) =>
    rows.push({ pk: `${DOC}#${chatId}`, sk: `row-${rows.length}`, kind: EventDocAiChatRowKind.File, attachment });

  return { run, jsonFiles, uploadLinks, downloadLinks, redacted, chats, rows, writtenBytes, extracted, extraction, finishUpload, sendFile };
};

describe('isEventDocAiChatFileId', () => {
  it('takes the ids this module mints', () => {
    expect(isEventDocAiChatFileId('0b1d2c3e-4f50-4a61-8b72-9c83d94ea5f6')).toBe(true);
    expect(isEventDocAiChatFileId('file-1')).toBe(true);
  });

  it("refuses anything that could step out of the chat's folder, and anything that is not text", () => {
    for (const bad of ['../chat-2/files/f1', 'a/b', 'a.b', '', ' ', 'x'.repeat(65), undefined, null, 7, { fileId: 'f1' }]) {
      expect(isEventDocAiChatFileId(bad)).toBe(false);
    }
  });
});

describe('askEventDocAiChatFileStage', () => {
  it("records what the file is beside where it will go, in the chat's own folder, and answers a link to upload it", () => {
    const storage = createChatFiles();

    const result = storage.run(askEventDocAiChatFileStage(DOC, upload));

    expect(result).toEqual({ fileId: 'file-1', uploadUrl: 'https://files.example/put/doc-1/chat-1/files/file-1/original.bin' });
    expect(storage.jsonFiles.get('doc-1/chat-1/files/file-1/meta.json')).toEqual({
      fileId: 'file-1',
      filename: 'report.pdf',
      mediaType: 'application/pdf',
      size: 2048,
      uploadedBy: 'user-7',
      uploadedAt: '2026-12-01T00:00:00.000Z',
    });
    expect(storage.uploadLinks).toEqual([
      {
        filepath: 'doc-1/chat-1/files/file-1/original.bin',
        expirationMs: EVENT_DOC_AI_CHAT_FILE_UPLOAD_URL_EXPIRY_MS,
        contentType: 'application/pdf',
      },
    ]);
  });

  it('keeps only the last part of a name sent as a path, and reads the kind whatever its case', () => {
    const storage = createChatFiles();

    storage.run(askEventDocAiChatFileStage(DOC, { ...upload, filename: 'C:\\scans\\..\\Report.PDF', mediaType: ' Application/PDF ' }));

    expect(storage.jsonFiles.get('doc-1/chat-1/files/file-1/meta.json')).toMatchObject({ filename: 'Report.PDF', mediaType: 'application/pdf' });
  });

  it.each([
    ['a kind the chat cannot read', { mediaType: 'application/zip' }, 'report.pdf cannot be added to a chat. PDFs, text files and images can.'],
    ['a file over the size limit', { size: EVENT_DOC_AI_CHAT_FILE_LIMITS.maxBytes + 1 }, 'report.pdf is too big. A file can be up to 30 MB.'],
    ['an empty file', { size: 0 }, 'report.pdf is empty.'],
    ['a file with no name', { filename: ' ' }, 'A file needs a name.'],
    ['a chat that is not on this document', { chatId: 'chat-of-another-document' }, 'No such chat.'],
  ])('refuses %s, and makes no record and no link', (_label: string, change: Partial<typeof upload>, message: string) => {
    const storage = createChatFiles();

    expect(() => storage.run(askEventDocAiChatFileStage(DOC, { ...upload, ...change }))).toThrow(message);
    expect(storage.jsonFiles.size).toBe(0);
    expect(storage.uploadLinks).toEqual([]);
  });
});

describe('askEventDocAiChatFilesAttach', () => {
  it('answers each file as an attachment built from its own record, whatever else the caller sent', () => {
    const storage = createChatFiles();
    const { fileId } = storage.run(askEventDocAiChatFileStage(DOC, upload));
    storage.finishUpload(fileId);

    const attachments = storage.run(
      askEventDocAiChatFilesAttach(DOC, CHAT, [{ fileId, filename: 'something-else.exe', mediaType: 'text/html', size: 1 } as { fileId: string }]),
    );

    expect(attachments).toEqual([{ fileId, filename: 'report.pdf', mediaType: 'application/pdf', size: 2048, pageCount: 3 }]);
  });

  it("reads the file's text when the message is sent, saving the pages and the page facts beside the file", () => {
    const storage = createChatFiles();
    const { fileId } = storage.run(askEventDocAiChatFileStage(DOC, upload));
    storage.finishUpload(fileId);

    storage.run(askEventDocAiChatFilesAttach(DOC, CHAT, [{ fileId }]));

    expect(storage.extracted).toEqual([{ filepath: `doc-1/chat-1/files/${fileId}/original.bin`, mediaType: 'application/pdf' }]);
    expect(storage.jsonFiles.get(`doc-1/chat-1/files/${fileId}/pages.json`)).toEqual({ pageCount: 3, pages: storage.extraction.pages });
    expect(storage.jsonFiles.get(`doc-1/chat-1/files/${fileId}/meta.json`)).toMatchObject({
      filename: 'report.pdf',
      pageCount: 3,
      pagesWithoutText: 1,
    });
  });

  it('still attaches a file whose text cannot be read, without a page count', () => {
    const storage = createChatFiles();
    const { fileId } = storage.run(askEventDocAiChatFileStage(DOC, upload));
    storage.finishUpload(fileId);
    storage.extraction.error = 'Invalid';

    expect(storage.run(askEventDocAiChatFilesAttach(DOC, CHAT, [{ fileId }]))).toEqual([
      { fileId, filename: 'report.pdf', mediaType: 'application/pdf', size: 2048 },
    ]);
    expect(storage.jsonFiles.has(`doc-1/chat-1/files/${fileId}/pages.json`)).toBe(false);
  });

  it('does not read text out of an image', () => {
    const storage = createChatFiles();
    const { fileId } = storage.run(askEventDocAiChatFileStage(DOC, { ...upload, filename: 'site.png', mediaType: 'image/png' }));
    storage.finishUpload(fileId);

    expect(storage.run(askEventDocAiChatFilesAttach(DOC, CHAT, [{ fileId }]))).toEqual([
      { fileId, filename: 'site.png', mediaType: 'image/png', size: 2048 },
    ]);
    expect(storage.extracted).toEqual([]);
  });

  it('refuses a file whose upload was asked for and never made', () => {
    const storage = createChatFiles();
    const { fileId } = storage.run(askEventDocAiChatFileStage(DOC, upload));

    expect(() => storage.run(askEventDocAiChatFilesAttach(DOC, CHAT, [{ fileId }]))).toThrow('was not found in this chat');
  });

  it('refuses a file that was uploaded into another chat', () => {
    const storage = createChatFiles();
    storage.chats.push({ docId: DOC, chatId: 'chat-2' });
    const { fileId } = storage.run(askEventDocAiChatFileStage(DOC, { ...upload, chatId: 'chat-2' }));
    storage.finishUpload(fileId, 'chat-2');

    expect(() => storage.run(askEventDocAiChatFilesAttach(DOC, CHAT, [{ fileId }]))).toThrow('was not found in this chat');
  });

  it('refuses an id that is not the shape of one before looking anywhere', () => {
    const storage = createChatFiles();

    expect(() => storage.run(askEventDocAiChatFilesAttach(DOC, CHAT, [{ fileId: '../chat-2/files/file-1' }]))).toThrow(
      'An attachment has no valid file id.',
    );
  });

  it('answers nothing for a message with no files', () => {
    expect(createChatFiles().run(askEventDocAiChatFilesAttach(DOC, CHAT, []))).toEqual([]);
  });
});

describe('askEventDocAiChatFilePagesLoad', () => {
  it('reads the text out of a file once, and answers what it saved every time after', () => {
    const storage = createChatFiles();
    const { fileId } = storage.run(askEventDocAiChatFileStage(DOC, upload));
    storage.finishUpload(fileId);

    const first = storage.run(askEventDocAiChatFilePagesLoad(DOC, CHAT, fileId, 'application/pdf'));
    const second = storage.run(askEventDocAiChatFilePagesLoad(DOC, CHAT, fileId, 'application/pdf'));

    expect(first).toEqual({ pageCount: 3, pages: storage.extraction.pages });
    expect(second).toEqual(first);
    expect(storage.extracted).toHaveLength(1);
  });

  it('fails as the reading did, and saves nothing, when the file cannot be read', () => {
    const storage = createChatFiles();
    const { fileId } = storage.run(askEventDocAiChatFileStage(DOC, upload));
    storage.finishUpload(fileId);
    storage.extraction.error = 'TooLarge';

    expect(() => storage.run(askEventDocAiChatFilePagesLoad(DOC, CHAT, fileId, 'application/pdf'))).toThrow();
    expect(storage.jsonFiles.has(`doc-1/chat-1/files/${fileId}/pages.json`)).toBe(false);
    expect(storage.jsonFiles.get(`doc-1/chat-1/files/${fileId}/meta.json`)).not.toHaveProperty('pageCount');
  });
});

describe('askEventDocAiChatFileAdd', () => {
  const base64Data = Buffer.from('%PDF-1.4 a small file').toString('base64');
  const input = { filename: 'statement.pdf', mediaType: 'application/pdf', base64Data, addedBy: 'assistant' };

  it("makes the file one of the chat's own: bytes, meta, pages and a file row of the assistant's", () => {
    const storage = createChatFiles();

    const attachment = storage.run(askEventDocAiChatFileAdd(DOC, CHAT, input));

    expect(attachment).toEqual({ fileId: 'file-1', filename: 'statement.pdf', mediaType: 'application/pdf', size: 21, pageCount: 3 });
    expect(storage.writtenBytes).toEqual([{ filepath: 'doc-1/chat-1/files/file-1/original.bin', mimetype: 'application/pdf', base64Data }]);
    expect(storage.jsonFiles.get('doc-1/chat-1/files/file-1/meta.json')).toMatchObject({
      filename: 'statement.pdf',
      size: 21,
      uploadedBy: 'assistant',
      pageCount: 3,
    });
    expect(storage.rows).toEqual([expect.objectContaining({ role: 'assistant', kind: EventDocAiChatRowKind.File, attachment })]);
  });

  it('can then be found, and downloaded, like any file sent in the chat', () => {
    const storage = createChatFiles();
    const { fileId } = storage.run(askEventDocAiChatFileAdd(DOC, CHAT, input));

    expect(storage.run(askEventDocAiChatFileResolve(DOC, CHAT, fileId)).filename).toBe('statement.pdf');
    expect(storage.run(askEventDocAiChatFileDownloadLink(DOC, CHAT, fileId)).url).toContain(`files/${fileId}/original.bin`);
  });

  it('answers the file already there when the same id is added twice, writing nothing more', () => {
    const storage = createChatFiles();
    const first = storage.run(askEventDocAiChatFileAdd(DOC, CHAT, { ...input, fileId: 'record-42' }));
    const second = storage.run(askEventDocAiChatFileAdd(DOC, CHAT, { ...input, fileId: 'record-42', filename: 'renamed.pdf' }));

    expect(first.fileId).toBe('record-42');
    expect(second).toEqual(first);
    expect(storage.writtenBytes).toHaveLength(1);
    expect(storage.rows).toHaveLength(1);
  });

  it.each([
    ['a kind a chat cannot read', { mediaType: 'application/zip' }, 'cannot be added to a chat'],
    ['an empty file', { base64Data: '' }, 'is empty'],
    ['an id that could step out of the chat', { fileId: '../chat-2/files/x' }, 'letters, digits and hyphens'],
  ])('refuses %s, and writes nothing', (_label: string, change: Partial<typeof input>, said: string) => {
    const storage = createChatFiles();

    expect(() => storage.run(askEventDocAiChatFileAdd(DOC, CHAT, { ...input, ...change }))).toThrow(said);
    expect(storage.writtenBytes).toEqual([]);
    expect(storage.rows).toEqual([]);
  });
});

describe('askEventDocAiChatFileResolve', () => {
  const attachment = { fileId: 'file-9', filename: 'report.pdf', mediaType: 'application/pdf', size: 2048, pageCount: 3 };

  it('answers a file a message in this chat carries', () => {
    const storage = createChatFiles();
    storage.sendFile(attachment);

    expect(storage.run(askEventDocAiChatFileResolve(DOC, CHAT, 'file-9'))).toEqual(attachment);
  });

  it('refuses a file that was uploaded here and never sent', () => {
    const storage = createChatFiles();
    const { fileId } = storage.run(askEventDocAiChatFileStage(DOC, upload));
    storage.finishUpload(fileId);

    expect(() => storage.run(askEventDocAiChatFileResolve(DOC, CHAT, fileId))).toThrow('That file is not part of this chat.');
  });

  it('refuses a file sent in another chat of the same document', () => {
    const storage = createChatFiles();
    storage.sendFile(attachment, 'chat-2');

    expect(() => storage.run(askEventDocAiChatFileResolve(DOC, CHAT, 'file-9'))).toThrow('That file is not part of this chat.');
  });

  it('refuses what is not a file id with the same sentence, so an id cannot be tested for', () => {
    const storage = createChatFiles();
    storage.sendFile(attachment);

    for (const bad of ['../chat-2/files/file-9', '', undefined, { fileId: 'file-9' }]) {
      expect(() => storage.run(askEventDocAiChatFileResolve(DOC, CHAT, bad))).toThrow('That file is not part of this chat.');
    }
  });
});

describe('askEventDocAiChatFileDownloadLink', () => {
  it('answers a short-lived link that downloads a file sent in the chat under its own name, and keeps the link out of the log', () => {
    const storage = createChatFiles();
    storage.sendFile({ fileId: 'file-9', filename: 'Q3 report.pdf' });

    const { url } = storage.run(askEventDocAiChatFileDownloadLink(DOC, CHAT, 'file-9'));

    expect(url).toBe('https://files.example/get/doc-1/chat-1/files/file-9/original.bin?signature=abc');
    expect(storage.downloadLinks).toEqual([
      {
        filepath: 'doc-1/chat-1/files/file-9/original.bin',
        expirationMs: EVENT_DOC_AI_CHAT_FILE_DOWNLOAD_URL_EXPIRY_MS,
        downloadFilename: 'Q3 report.pdf',
      },
    ]);
    expect(storage.redacted).toEqual([url]);
  });

  it('makes no link for a file that is not part of the chat', () => {
    const storage = createChatFiles();

    expect(() => storage.run(askEventDocAiChatFileDownloadLink(DOC, CHAT, 'file-9'))).toThrow('That file is not part of this chat.');
    expect(storage.downloadLinks).toEqual([]);
  });
});
