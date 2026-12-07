import { AskResponse } from '@qpqjs/core';
import { HTTPEvent, HTTPEventResponse, qpqWebServerUtils } from '@qpqjs/webserver';

import { askMailboxDeleteMessage } from '../../logic/askMailboxDeleteMessage';
import { askMailboxRequest } from '../askMailboxRequest';

/** DELETE {basePath}/{mailbox}/messages/{id}: delete a message, its bodies and its attachments for good. */
export function* remove(_event: HTTPEvent, params: { mailbox: string; id: string }): AskResponse<HTTPEventResponse> {
  const mailbox = yield* askMailboxRequest(params.mailbox);

  yield* askMailboxDeleteMessage(mailbox.name, params.id);

  return qpqWebServerUtils.toJsonEventResponse({ ok: true });
}
