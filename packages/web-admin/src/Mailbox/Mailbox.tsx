import { Nullable } from '@qpqjs/core';

import { useState } from 'react';
import { Box, CircularProgress } from '@mui/material';

import { useMailboxes } from './hooks';
import { MailboxList } from './MailboxList';
import { MailboxMessageView } from './MailboxMessageView';

/** The Mailboxes tab: the declared mailboxes, each one's messages, drilling into one message. */
export function Mailbox() {
  const mailboxes = useMailboxes();

  const [selectedMailbox, setSelectedMailbox] = useState<Nullable<string>>(null);
  const [selectedMessageId, setSelectedMessageId] = useState<Nullable<string>>(null);

  const mailbox = selectedMailbox ?? mailboxes[0]?.name ?? null;

  if (!mailbox) {
    return (
      <Box sx={{ p: 3 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (selectedMessageId) {
    return <MailboxMessageView mailbox={mailbox} messageId={selectedMessageId} onBack={() => setSelectedMessageId(null)} />;
  }

  return <MailboxList mailbox={mailbox} mailboxes={mailboxes} onOpen={setSelectedMessageId} onSelectMailbox={setSelectedMailbox} />;
}
