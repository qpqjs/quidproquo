import { ErrorTypeEnum, GuidActionType, NetworkActionType, StateActionType } from '@qpqjs/core';
import { runStory, throwsError } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { ServiceActionType } from '../../webSocketQueue/actions/ServiceActionType';
import { EventDocAiStagedFileStatus } from '../models/EventDocAiStagedFileStatus';
import { eventDocAiReducer } from '../module/eventDocAiReducer';
import { createInitialEventDocAiState } from '../module/logic/createInitialEventDocAiState';
import { eventDocAiChatFileMediaType } from '../module/logic/eventDocAiChatFileMediaType';
import { selectEventDocAiIsStagingFiles } from '../module/selectors/selectEventDocAiIsStagingFiles';
import type { EventDocAiState } from '../module/types/EventDocAiState';
import { askEventDocAiFileLinkFetch } from './askEventDocAiFileLinkFetch';
import { askEventDocAiSendMessage } from './askEventDocAiSendMessage';
import { askEventDocAiStageFile } from './askEventDocAiStageFile';
import { askEventDocAiStageFiles } from './askEventDocAiStageFiles';
import { askEventDocAiUnstageFile } from './askEventDocAiUnstageFile';

type ServiceCall = { method: string; payload: Record<string, unknown> };
type Options = { state?: Partial<EventDocAiState>; uploadRefused?: string; putStatus?: number; sendFails?: boolean };

const pickedFile = (name: string, type: string, size: number) => ({ name, type, size }) as File;
const pdf = pickedFile('report.pdf', 'application/pdf', 2048);

// A chat screen with real state: every dispatch goes through the module's reducer, as it does in the browser.
const createScreen = ({ state: startState = {}, uploadRefused, putStatus = 200, sendFails = false }: Options = {}) => {
  let state: EventDocAiState = { ...createInitialEventDocAiState(), ...startState };
  const serviceCalls: ServiceCall[] = [];
  const puts: { url: string; contentType: string; body: unknown }[] = [];
  let minted = 0;

  const mocks = {
    [StateActionType.Read]: () => state,
    [StateActionType.Dispatch]: (action: { payload: { action: Parameters<typeof eventDocAiReducer>[1] } }) => {
      [state] = eventDocAiReducer(state, action.payload.action);
    },
    [GuidActionType.New]: () => `local-${++minted}`,
    [ServiceActionType.Request]: (action: { payload: ServiceCall }) => {
      serviceCalls.push(action.payload);
      const { method } = action.payload;

      if (method.endsWith('ChatCreate')) {
        return { docId: 'doc-1', chatId: 'chat-new', name: 'New chat' };
      }
      if (method.endsWith('ChatFileUpload')) {
        return uploadRefused ? throwsError(ErrorTypeEnum.Invalid, uploadRefused) : { fileId: 'file-1', uploadUrl: 'https://files.example/put' };
      }
      if (method.endsWith('ChatFileDownload')) {
        return { url: 'https://files.example/get?signature=abc' };
      }
      if (method.endsWith('ChatSend')) {
        return sendFails ? throwsError(ErrorTypeEnum.GenericError, 'model unavailable') : { complete: true };
      }

      return { rows: [], hasMore: false };
    },
    [NetworkActionType.Request]: (action: { payload: { url: string; headers: Record<string, string>; body: unknown } }) => {
      puts.push({ url: action.payload.url, contentType: action.payload.headers['Content-Type']!, body: action.payload.body });
      return { status: putStatus, data: '', headers: {} };
    },
  };

  return {
    run: <T>(story: Generator<any, T, any>): T => runStory(story, mocks) as T,
    getState: () => state,
    serviceCalls,
    puts,
    callsTo: (verb: string) => serviceCalls.filter(({ method }) => method.endsWith(verb)),
  };
};

const ready = {
  localId: 'local-9',
  fileId: 'file-9',
  filename: 'a.pdf',
  mediaType: 'application/pdf',
  size: 10,
  status: EventDocAiStagedFileStatus.Ready,
  error: null,
};

describe('eventDocAiChatFileMediaType', () => {
  it('uses the type the browser gave, and reads the name when it gave none', () => {
    expect(eventDocAiChatFileMediaType('a.PDF', ' Application/PDF ')).toBe('application/pdf');
    expect(eventDocAiChatFileMediaType('notes.md', '')).toBe('text/markdown');
    expect(eventDocAiChatFileMediaType('data.CSV', '')).toBe('text/csv');
    expect(eventDocAiChatFileMediaType('mystery', '')).toBe('');
  });
});

describe('askEventDocAiStageFile', () => {
  it('uploads a picked file into the open chat and shows it ready, with the id the server gave', () => {
    const screen = createScreen({ state: { activeChatId: 'chat-1' } });

    screen.run(askEventDocAiStageFile(pdf));

    expect(screen.callsTo('ChatFileUpload')[0]!.payload).toMatchObject({
      chatId: 'chat-1',
      filename: 'report.pdf',
      mediaType: 'application/pdf',
      size: 2048,
    });
    expect(screen.puts).toEqual([{ url: 'https://files.example/put', contentType: 'application/pdf', body: pdf }]);
    expect(screen.getState().stagedFiles).toEqual([
      {
        localId: 'local-1',
        fileId: 'file-1',
        filename: 'report.pdf',
        mediaType: 'application/pdf',
        size: 2048,
        status: EventDocAiStagedFileStatus.Ready,
        error: null,
      },
    ]);
  });

  it('makes a chat when none is open, and uploads into it', () => {
    const screen = createScreen();

    screen.run(askEventDocAiStageFile(pdf));

    expect(screen.getState().activeChatId).toBe('chat-new');
    expect(screen.callsTo('ChatFileUpload')[0]!.payload.chatId).toBe('chat-new');
    expect(screen.getState().stagedFiles[0]!.status).toBe(EventDocAiStagedFileStatus.Ready);
  });

  it('stages several files into one chat when none was open', () => {
    const screen = createScreen();

    screen.run(askEventDocAiStageFiles([pdf, pickedFile('site.png', 'image/png', 10)]));

    expect(screen.callsTo('ChatCreate')).toHaveLength(1);
    expect(screen.callsTo('ChatFileUpload').map(({ payload }) => payload.chatId)).toEqual(['chat-new', 'chat-new']);
    expect(screen.getState().stagedFiles.map(({ filename }) => filename)).toEqual(['report.pdf', 'site.png']);
  });

  it('refuses a file that can never be taken before making a chat or asking the server', () => {
    const screen = createScreen();

    screen.run(askEventDocAiStageFile(pickedFile('archive.zip', 'application/zip', 2048)));

    expect(screen.serviceCalls).toEqual([]);
    expect(screen.getState().stagedFiles[0]).toMatchObject({
      status: EventDocAiStagedFileStatus.Refused,
      error: 'archive.zip cannot be added to a chat. PDFs, text files and images can.',
    });
  });

  it.each([
    ['the server refuses it', { uploadRefused: 'No such chat.' }, 'No such chat.'],
    ['the upload fails', { putStatus: 403 }, 'The upload failed (403).'],
  ])('shows the file refused, with the reason, when %s', (_label: string, options: Options, error: string) => {
    const screen = createScreen({ state: { activeChatId: 'chat-1' }, ...options });

    screen.run(askEventDocAiStageFile(pdf));

    expect(screen.getState().stagedFiles[0]).toMatchObject({ fileId: null, status: EventDocAiStagedFileStatus.Refused, error });
  });
});

describe('staged files in state', () => {
  it('are emptied when another chat is opened, and kept when the same chat is set again', () => {
    const state = { ...createInitialEventDocAiState(), activeChatId: 'chat-1', stagedFiles: [ready] };
    const setActiveChat = (chatId: string) => eventDocAiReducer(state, { type: 'eventDocAi/SetActiveChat', payload: { chatId } } as never)[0];

    expect(setActiveChat('chat-1').stagedFiles).toEqual([ready]);
    expect(setActiveChat('chat-2').stagedFiles).toEqual([]);
  });

  it('count as staging only while one is uploading', () => {
    const state = createInitialEventDocAiState();

    expect(selectEventDocAiIsStagingFiles({ ...state, stagedFiles: [ready] })).toBe(false);
    expect(selectEventDocAiIsStagingFiles({ ...state, stagedFiles: [ready, { ...ready, status: EventDocAiStagedFileStatus.Uploading }] })).toBe(true);
  });

  it('lose a file when it is removed', () => {
    const screen = createScreen({ state: { activeChatId: 'chat-1', stagedFiles: [ready] } });

    screen.run(askEventDocAiUnstageFile('local-9'));

    expect(screen.getState().stagedFiles).toEqual([]);
  });
});

describe('askEventDocAiSendMessage with staged files', () => {
  it('sends only the ids of the ready files, shows them on the message, and empties the list', () => {
    const refused = { ...ready, localId: 'local-8', fileId: null, status: EventDocAiStagedFileStatus.Refused, error: 'No.' };
    const screen = createScreen({ state: { activeChatId: 'chat-1', stagedFiles: [ready, refused] } });

    screen.run(askEventDocAiSendMessage('What does this say?'));

    expect(screen.callsTo('ChatSend')[0]!.payload).toMatchObject({
      chatId: 'chat-1',
      message: 'What does this say?',
      attachments: [{ fileId: 'file-9' }],
    });
    expect(screen.getState().stagedFiles).toEqual([]);
    expect(screen.getState().chatMessages[0]!.segments[0]).toEqual({
      type: 'file',
      attachment: { fileId: 'file-9', filename: 'a.pdf', mediaType: 'application/pdf', size: 10 },
    });
  });

  it('sends nothing while a file is still uploading, and says why', () => {
    const uploading = { ...ready, fileId: null, status: EventDocAiStagedFileStatus.Uploading };
    const screen = createScreen({ state: { activeChatId: 'chat-1', stagedFiles: [uploading] } });

    screen.run(askEventDocAiSendMessage('Hi'));

    expect(screen.callsTo('ChatSend')).toEqual([]);
    expect(screen.getState().error).toBe('A file is still uploading. Send again once it has finished.');
    expect(screen.getState().stagedFiles).toEqual([uploading]);
  });

  it('puts the files back when the send fails, so it can be tried again', () => {
    const screen = createScreen({ state: { activeChatId: 'chat-1', stagedFiles: [ready] }, sendFails: true });

    screen.run(askEventDocAiSendMessage('Hi'));

    expect(screen.getState().stagedFiles).toEqual([ready]);
  });
});

describe('askEventDocAiFileLinkFetch', () => {
  it('asks for a link to a file of the open chat', () => {
    const screen = createScreen({ state: { activeChatId: 'chat-1' } });

    expect(screen.run(askEventDocAiFileLinkFetch('file-9'))).toBe('https://files.example/get?signature=abc');
    expect(screen.callsTo('ChatFileDownload')[0]!.payload).toMatchObject({ chatId: 'chat-1', fileId: 'file-9' });
  });

  it('answers nothing with no chat open', () => {
    expect(createScreen().run(askEventDocAiFileLinkFetch('file-9'))).toBeNull();
  });
});
