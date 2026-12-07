/**
 * Where one attachment is kept on the mailbox drive. Named by its position only: the sender's
 * file name is untrusted and never becomes part of a path.
 */
export const mailboxAttachmentPath = (mailbox: string, id: string, index: number): string => `${mailbox}/${id}/attachments/${index}`;
