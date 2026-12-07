import { askFileGenerateTemporarySecureUrl, AskResponse, askThrowError, ErrorTypeEnum } from '@qpqjs/core';

import { MAILBOX_ATTACHMENT_URL_EXPIRY_MS } from '../constants/MAILBOX_ATTACHMENT_URL_EXPIRY_MS';
import { MAILBOX_DRIVE } from '../constants/MAILBOX_DRIVE';
import { askMailboxRequireMessage } from './askMailboxRequireMessage';
import { mailboxAttachmentPath } from './mailboxAttachmentPath';

/**
 * A short-lived link that downloads one attachment. The link always downloads (it carries a
 * download file name) and the file was stored with a neutral type, so the browser never opens
 * a stranger's file inside the page.
 */
export function* askMailboxAttachmentUrl(mailbox: string, id: string, index: number): AskResponse<string> {
  const message = yield* askMailboxRequireMessage(mailbox, id);

  const attachment = message.attachments.find((candidate) => candidate.index === index);
  if (!attachment) {
    return yield* askThrowError(ErrorTypeEnum.NotFound, 'No such attachment on this message.');
  }

  return yield* askFileGenerateTemporarySecureUrl(
    MAILBOX_DRIVE,
    mailboxAttachmentPath(mailbox, id, index),
    MAILBOX_ATTACHMENT_URL_EXPIRY_MS,
    undefined,
    {
      downloadFilename: attachment.filename,
    },
  );
}
