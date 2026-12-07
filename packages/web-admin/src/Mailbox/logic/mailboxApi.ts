import { MailboxDefinition, MailboxMessage, MailboxMessageDetail, MailboxMessagePage } from '@qpqjs/features';

import { apiRequestDelete, apiRequestGet, apiRequestPost } from '../../logic';

// Thin fetch layer over the mailbox routes (defineMailboxes mounts them under /v1/mailbox).
// Every path segment that comes from data is encoded, so a value can never change the route.

const collectionPath = '/v1/mailbox';

const messagesPath = (mailbox: string): string => `${collectionPath}/${encodeURIComponent(mailbox)}/messages`;

const messagePath = (mailbox: string, id: string): string => `${messagesPath(mailbox)}/${encodeURIComponent(id)}`;

/** The mailboxes the admin service declares. */
export const fetchMailboxes = async (apiBaseUrl: string, accessToken?: string): Promise<MailboxDefinition[]> =>
  apiRequestGet<MailboxDefinition[]>(collectionPath, apiBaseUrl, accessToken);

/** One page of a mailbox, newest first. Pass the last page's `nextPageKey` to continue. */
export const fetchMailboxMessages = async (
  mailbox: string,
  apiBaseUrl: string,
  accessToken?: string,
  nextPageKey?: string,
): Promise<MailboxMessagePage> => {
  const query = nextPageKey ? `?nextPageKey=${encodeURIComponent(nextPageKey)}` : '';

  return apiRequestGet<MailboxMessagePage>(`${messagesPath(mailbox)}${query}`, apiBaseUrl, accessToken);
};

/** One message with its bodies. */
export const fetchMailboxMessage = async (mailbox: string, id: string, apiBaseUrl: string, accessToken?: string): Promise<MailboxMessageDetail> =>
  apiRequestGet<MailboxMessageDetail>(messagePath(mailbox, id), apiBaseUrl, accessToken);

/** Marks a message read or unread. */
export const setMailboxMessageRead = async (
  mailbox: string,
  id: string,
  read: boolean,
  apiBaseUrl: string,
  accessToken?: string,
): Promise<MailboxMessage> => apiRequestPost<MailboxMessage>(`${messagePath(mailbox, id)}/read`, { read }, apiBaseUrl, accessToken);

/** Deletes a message, its bodies and its attachments for good. */
export const deleteMailboxMessage = async (mailbox: string, id: string, apiBaseUrl: string, accessToken?: string): Promise<void> => {
  await apiRequestDelete(messagePath(mailbox, id), apiBaseUrl, accessToken);
};

/** A short-lived link that downloads one attachment. */
export const fetchMailboxAttachmentUrl = async (
  mailbox: string,
  id: string,
  index: number,
  apiBaseUrl: string,
  accessToken?: string,
): Promise<string> => {
  const { url } = await apiRequestGet<{ url: string }>(`${messagePath(mailbox, id)}/attachments/${index}`, apiBaseUrl, accessToken);

  return url;
};
