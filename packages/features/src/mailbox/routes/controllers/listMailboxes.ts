import { askConfigGetGlobal, AskResponse } from '@qpqjs/core';
import { HTTPEventResponse, qpqWebServerUtils } from '@qpqjs/webserver';

import { MAILBOX_DEFINITIONS_GLOBAL } from '../../constants/MAILBOX_DEFINITIONS_GLOBAL';
import { MailboxDefinition } from '../../models/MailboxDefinition';

/** GET {basePath}: the declared mailboxes. */
export function* listMailboxes(): AskResponse<HTTPEventResponse> {
  return qpqWebServerUtils.toJsonEventResponse(yield* askConfigGetGlobal<MailboxDefinition[]>(MAILBOX_DEFINITIONS_GLOBAL));
}
