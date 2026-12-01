import { createServiceRequester } from '../../../webSocketQueue/logic/service';
import { askEventDocAiRead } from '../../context';
import { askEventDocAiChatFileStage } from '../../logic/askEventDocAiChatFileStage';
import { eventDocAiServiceRequest } from '../../logic/eventDocAiServiceRequest';
import type { EventDocAiChatFileUploadPayload, EventDocAiChatFileUploadResult } from '../../models';

const askChatFileUploadRequest = createServiceRequester<EventDocAiChatFileUploadPayload, EventDocAiChatFileUploadResult>(
  'eventDocAi',
  'ChatFileUpload',
);

export const onChatFileUpload = eventDocAiServiceRequest(askChatFileUploadRequest, function* askOnChatFileUpload(payload) {
  const { docId } = yield* askEventDocAiRead();

  return yield* askEventDocAiChatFileStage(docId, payload);
});
