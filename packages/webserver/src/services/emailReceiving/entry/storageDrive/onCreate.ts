import { askConfigGetGlobal, askFileDelete, askFileReadBinaryContents, askInlineFunctionExecute, askRedactString, AskResponse } from '@qpqjs/core';

import { askEmailParse } from '../../../../actions/email/askEmailParse';
import { EmailReceivedEvent, EmailReceivedEventResponse } from '../../../../types/EmailReceivedEvent';
import { StorageDriveEvent, StorageDriveEventResponse } from '../../../../types/StorageDriveEvent';
import { EMAIL_RECEIVER_ON_EMAIL_GLOBAL } from '../../constants/emailReceivingGlobals';

/**
 * The receiver drive's create handler: each object the mail provider wrote is one message.
 * It is parsed here and handed to the receiver's onEmail, then deleted; a message whose
 * handler throws stays until the drive's lifecycle rule sweeps it.
 *
 * Mail is other people's words, so its content is marked sensitive in this story's log: the
 * raw message as soon as it is read, then the parsed bodies and attachments. The log viewer
 * shows who wrote to whom and the subject, never what was said. A handler's own log is
 * separate: one that reads the bodies marks them itself.
 */
export function* onCreate(event: StorageDriveEvent): AskResponse<StorageDriveEventResponse> {
  const onEmailFunctionName = yield* askConfigGetGlobal<string>(EMAIL_RECEIVER_ON_EMAIL_GLOBAL);

  for (const filepath of event.filePaths) {
    const raw = yield* askFileReadBinaryContents(event.driveName, filepath);
    yield* askRedactString(raw.base64Data);

    const message = yield* askEmailParse(raw.base64Data);

    for (const content of [message.text, message.html, ...message.attachments.map((attachment) => attachment.base64Data)]) {
      if (content) {
        yield* askRedactString(content);
      }
    }

    yield* askInlineFunctionExecute<EmailReceivedEventResponse, EmailReceivedEvent>(onEmailFunctionName, { message });

    yield* askFileDelete(event.driveName, [filepath]);
  }
}
