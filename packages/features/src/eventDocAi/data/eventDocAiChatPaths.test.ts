import { describe, expect, it } from 'vitest';

import { EventDocAiChatFilePart } from '../models/EventDocAiChatFilePart';
import { eventDocAiChatFilePath } from './eventDocAiChatFilePath';
import { eventDocAiChatFolderPath } from './eventDocAiChatFolderPath';
import { eventDocAiChatRowContentPath } from './eventDocAiChatRowContentPath';

describe('the chat blobs drive layout', () => {
  it('keeps everything of one chat under its document and then its own id', () => {
    expect(eventDocAiChatFolderPath('doc-1', 'chat-1')).toBe('doc-1/chat-1');
  });

  it('keeps big row content in a folder of its own', () => {
    expect(eventDocAiChatRowContentPath('doc-1', 'chat-1', 'row-7')).toBe('doc-1/chat-1/row-content/row-7.json');
  });

  it("keeps each part of a file in that file's folder", () => {
    expect(eventDocAiChatFilePath('doc-1', 'chat-1', 'file-9', EventDocAiChatFilePart.Original)).toBe('doc-1/chat-1/files/file-9/original.bin');
    expect(eventDocAiChatFilePath('doc-1', 'chat-1', 'file-9', EventDocAiChatFilePart.Meta)).toBe('doc-1/chat-1/files/file-9/meta.json');
    expect(eventDocAiChatFilePath('doc-1', 'chat-1', 'file-9', EventDocAiChatFilePart.Pages)).toBe('doc-1/chat-1/files/file-9/pages.json');
  });

  it('never puts a file where row content is looked for, or the other way round', () => {
    const rowContent = eventDocAiChatRowContentPath('doc-1', 'chat-1', 'files');
    const file = eventDocAiChatFilePath('doc-1', 'chat-1', 'row-content', EventDocAiChatFilePart.Original);

    expect(rowContent.startsWith('doc-1/chat-1/row-content/')).toBe(true);
    expect(file.startsWith('doc-1/chat-1/files/')).toBe(true);
  });
});
