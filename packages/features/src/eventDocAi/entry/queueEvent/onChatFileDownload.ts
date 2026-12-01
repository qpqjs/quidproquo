import { createServiceRequester } from '../../../webSocketQueue/logic/service';
import { askEventDocAiRead } from '../../context';
import { askEventDocAiChatFileDownloadLink } from '../../logic/askEventDocAiChatFileDownloadLink';
import { eventDocAiServiceRequest } from '../../logic/eventDocAiServiceRequest';
import type { EventDocAiChatFileDownloadPayload, EventDocAiChatFileDownloadResult } from '../../models';

const askChatFileDownloadRequest = createServiceRequester<EventDocAiChatFileDownloadPayload, EventDocAiChatFileDownloadResult>(
  'eventDocAi',
  'ChatFileDownload',
);

export const onChatFileDownload = eventDocAiServiceRequest(askChatFileDownloadRequest, function* askOnChatFileDownload(payload) {
  const { docId } = yield* askEventDocAiRead();

  return yield* askEventDocAiChatFileDownloadLink(docId, payload.chatId, payload.fileId);
});
