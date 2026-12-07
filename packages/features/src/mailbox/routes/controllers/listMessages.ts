import { AskResponse } from '@qpqjs/core';
import { HTTPEvent, HTTPEventResponse, qpqWebServerUtils } from '@qpqjs/webserver';

import { askMailboxMessagesPage } from '../../data/askMailboxMessagesPage';
import { askMailboxRequest } from '../askMailboxRequest';

/** GET {basePath}/{mailbox}/messages: one page of the mailbox, newest first. `?nextPageKey=` continues. */
export function* listMessages(event: HTTPEvent, params: { mailbox: string }): AskResponse<HTTPEventResponse> {
  const mailbox = yield* askMailboxRequest(params.mailbox);

  const nextPageKey = event.query['nextPageKey'];

  return qpqWebServerUtils.toJsonEventResponse(
    yield* askMailboxMessagesPage(mailbox.name, typeof nextPageKey === 'string' ? nextPageKey : undefined),
  );
}
