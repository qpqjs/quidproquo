/** Where a message's bodies are kept on the mailbox drive. */
export const mailboxMessageBodyPath = (mailbox: string, id: string): string => `${mailbox}/${id}/body.json`;
