import { AskResponse } from '@qpqjs/core';
import { HTTPEvent, HTTPEventResponse, qpqWebServerUtils } from '@qpqjs/webserver';

import { askMailboxReadMessage } from '../../logic/askMailboxReadMessage';
import { askMailboxRequest } from '../askMailboxRequest';

/** GET {basePath}/{mailbox}/messages/{id}: one message with its bodies. */
export function* getMessage(_event: HTTPEvent, params: { mailbox: string; id: string }): AskResponse<HTTPEventResponse> {
  const mailbox = yield* askMailboxRequest(params.mailbox);

  return qpqWebServerUtils.toJsonEventResponse(yield* askMailboxReadMessage(mailbox.name, params.id));
}
