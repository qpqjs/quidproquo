import { AskResponse, askThrowError, ErrorTypeEnum } from '@qpqjs/core';
import { HTTPEvent, HTTPEventResponse, qpqWebServerUtils } from '@qpqjs/webserver';

import { askMailboxAttachmentUrl } from '../../logic/askMailboxAttachmentUrl';
import { askMailboxRequest } from '../askMailboxRequest';

/** GET {basePath}/{mailbox}/messages/{id}/attachments/{index}: a short-lived download link, as `{ url }`. */
export function* attachment(_event: HTTPEvent, params: { mailbox: string; id: string; index: string }): AskResponse<HTTPEventResponse> {
  const mailbox = yield* askMailboxRequest(params.mailbox);

  if (!/^[0-9]+$/.test(params.index)) {
    return yield* askThrowError(ErrorTypeEnum.NotFound, 'No such attachment on this message.');
  }

  const url = yield* askMailboxAttachmentUrl(mailbox.name, params.id, Number(params.index));

  return qpqWebServerUtils.toJsonEventResponse({ url });
}
