import { Nullable } from '@qpqjs/core';
import { MailboxDefinition, MailboxMessage } from '@qpqjs/features';
import { useAuthAccessToken, useBaseUrlResolvers } from '@qpqjs/web-react';

import { useEffect, useState } from 'react';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';

import { fetchMailboxMessages, formatMailboxAddresses } from './logic';
import { MailboxSenderChip } from './MailboxSenderChip';

type MailboxListProps = {
  mailboxes: MailboxDefinition[];
  mailbox: string;
  onSelectMailbox: (mailbox: string) => void;
  onOpen: (messageId: string) => void;
};

/** One mailbox's messages, newest first, a page at a time. Unread messages are bold. */
export function MailboxList({ mailboxes, mailbox, onSelectMailbox, onOpen }: MailboxListProps) {
  const urlResolvers = useBaseUrlResolvers();
  const accessToken = useAuthAccessToken();

  const [messages, setMessages] = useState<MailboxMessage[]>([]);
  const [nextPageKey, setNextPageKey] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Nullable<string>>(null);

  const load = async (fromPageKey?: string) => {
    setLoading(true);
    setError(null);
    try {
      const page = await fetchMailboxMessages(mailbox, urlResolvers.getApiUrl(), accessToken, fromPageKey);

      setMessages((current) => (fromPageKey ? [...current, ...page.items] : page.items));
      setNextPageKey(page.nextPageKey);
    } catch (loadError) {
      setError(`Failed to load the mailbox: ${loadError}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMessages([]);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mailbox]);

  return (
    <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Typography sx={{ flexGrow: 1 }} variant="h5">
          Mailboxes
        </Typography>
        <ToggleButtonGroup exclusive onChange={(_event, selected) => selected && onSelectMailbox(selected)} size="small" value={mailbox}>
          {mailboxes.map(({ name }) => (
            <ToggleButton key={name} value={name}>
              {name}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Button disabled={loading} onClick={() => load()} startIcon={<RefreshIcon />}>
          Refresh
        </Button>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>From</TableCell>
            <TableCell>Subject</TableCell>
            <TableCell>Sender</TableCell>
            <TableCell>Received</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {messages.map((message) => (
            <TableRow key={message.id} hover onClick={() => onOpen(message.id)} sx={{ cursor: 'pointer' }}>
              <TableCell sx={{ fontWeight: message.read ? 'normal' : 'bold' }}>{formatMailboxAddresses(message.from) || '(none given)'}</TableCell>
              <TableCell sx={{ fontWeight: message.read ? 'normal' : 'bold' }}>
                {message.subject || '(no subject)'}
                {message.attachments.length > 0 && <AttachFileIcon fontSize="inherit" sx={{ ml: 1, verticalAlign: 'middle' }} />}
              </TableCell>
              <TableCell>
                <MailboxSenderChip authentication={message.authentication} />
              </TableCell>
              <TableCell>{new Date(message.receivedAt).toLocaleString()}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {!loading && !error && messages.length === 0 && <Typography color="text.secondary">No messages.</Typography>}
      {loading && <CircularProgress />}
      {!loading && nextPageKey && (
        <Box>
          <Button onClick={() => load(nextPageKey)}>Load more</Button>
        </Box>
      )}
    </Box>
  );
}
