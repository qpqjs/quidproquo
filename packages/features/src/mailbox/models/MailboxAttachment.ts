/** What the index row keeps about one attachment; the file itself is on the mailbox drive. */
export type MailboxAttachment = {
  /** The attachment's position in the message, which is also its file name on the drive. */
  index: number;
  /** The name the sender gave it. Untrusted: shown as text and offered as the download name only. */
  filename: string;
  /** The type the sender claimed. Untrusted: never used to decide how the file is served. */
  mimeType: string;
  sizeBytes: number;
};
