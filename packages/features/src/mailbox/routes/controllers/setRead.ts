import { AskResponse, askThrowError, ErrorTypeEnum } from '@qpqjs/core';
import { HTTPEvent, HTTPEventResponse, qpqWebServerUtils } from '@qpqjs/webserver';

import { askEventDocParseBody } from '../../../eventDoc/routes/askEventDocParseBody';
import { askMailboxMessageSetRead } from '../../data/askMailboxMessageSetRead';
import { askMailboxRequireMessage } from '../../logic/askMailboxRequireMessage';
import { MailboxSetReadRequest } from '../../models/MailboxSetReadRequest';
import { askMailboxRequest } from '../askMailboxRequest';

/** POST {basePath}/{mailbox}/messages/{id}/read: mark a message read or unread (body `{ read }`). */
export function* setRead(event: HTTPEvent, params: { mailbox: string; id: string }): AskResponse<HTTPEventResponse> {
  const mailbox = yield* askMailboxRequest(params.mailbox);

  const { read } = yield* askEventDocParseBody<MailboxSetReadRequest>(event);
  if (typeof read !== 'boolean') {
    return yield* askThrowError(ErrorTypeEnum.BadRequest, 'read must be true or false.');
  }

  yield* askMailboxRequireMessage(mailbox.name, params.id);

  return qpqWebServerUtils.toJsonEventResponse(yield* askMailboxMessageSetRead(params.id, read));
}
