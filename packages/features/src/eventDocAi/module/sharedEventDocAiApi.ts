import { askEventDocAiFileLinkFetch } from '../logic/askEventDocAiFileLinkFetch';
import { askEventDocAiLoadChats } from '../logic/askEventDocAiLoadChats';
import { askEventDocAiNewChat } from '../logic/askEventDocAiNewChat';
import { askEventDocAiSelectChat } from '../logic/askEventDocAiSelectChat';
import { askEventDocAiSendMessage } from '../logic/askEventDocAiSendMessage';
import { askEventDocAiStageFile } from '../logic/askEventDocAiStageFile';
import { askEventDocAiStageFiles } from '../logic/askEventDocAiStageFiles';
import { askEventDocAiUnstageFile } from '../logic/askEventDocAiUnstageFile';

export const sharedEventDocAiApi = {
  askEventDocAiLoadChats,
  askEventDocAiNewChat,
  askEventDocAiSelectChat,
  askEventDocAiSendMessage,
  askEventDocAiStageFile,
  askEventDocAiStageFiles,
  askEventDocAiUnstageFile,
  askEventDocAiFileLinkFetch,
};
