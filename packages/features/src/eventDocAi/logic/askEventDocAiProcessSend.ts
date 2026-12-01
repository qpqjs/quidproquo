import { AskResponse } from '@qpqjs/core';

import type { ServiceRequestDeferred } from '../../webSocketQueue/logic/service';
import type { EventDocAiChatFileRef, EventDocAiChatSendResult } from '../models';
import { makeEventDocAiUserMessage } from '../module';
import { askEventDocAiChatFilesAttach } from './askEventDocAiChatFilesAttach';
import { askEventDocAiChatMessagesAppend } from './askEventDocAiChatMessagesAppend';
import { askEventDocAiChatMessagesLoad } from './askEventDocAiChatMessagesLoad';
import { askEventDocAiProvideChat } from './askEventDocAiProvideChat';
import { askEventDocAiStreamTurn } from './askEventDocAiStreamTurn';

/**
 * A new conversational turn: validates the attachments, saves the user message
 * (so a refresh mid-reply still shows the question), then streams the reply.
 */
export function* askEventDocAiProcessSend(
  docId: string,
  chatId: string,
  message: string,
  attachmentRefs: EventDocAiChatFileRef[] = [],
): AskResponse<EventDocAiChatSendResult | ServiceRequestDeferred> {
  // Only ids come from the caller. Each must be a file uploaded into this chat; what it is called and what kind it
  // is are read from the record made when its upload was asked for.
  const attachments = yield* askEventDocAiChatFilesAttach(docId, chatId, attachmentRefs);

  yield* askEventDocAiChatMessagesAppend(docId, chatId, [makeEventDocAiUserMessage(message, attachments)]);

  const history = yield* askEventDocAiChatMessagesLoad(docId, chatId);

  return yield* askEventDocAiProvideChat(chatId, askEventDocAiStreamTurn(docId, chatId, history, { isContinuation: false, lengthResumes: 0 }));
}
