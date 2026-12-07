import { Nullable } from '@qpqjs/core';
import { MailboxMessageDetail } from '@qpqjs/features';
import { useAuthAccessToken, useBaseUrlResolvers } from '@qpqjs/web-react';

import { useEffect, useState } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  Switch,
  Typography,
} from '@mui/material';

import {
  deleteMailboxMessage,
  fetchMailboxAttachmentUrl,
  fetchMailboxMessage,
  formatMailboxAddresses,
  isMailboxSenderVerified,
  setMailboxMessageRead,
  toSandboxedHtmlDocument,
} from './logic';
import { MailboxSenderChip } from './MailboxSenderChip';

type MailboxMessageViewProps = {
  mailbox: string;
  messageId: string;
  onBack: () => void;
};

/**
 * One message. The text version is what is shown. The formatted (HTML) version is off until
 * asked for, and then only inside a sandboxed frame where nothing runs and nothing loads,
 * because the HTML was written by a stranger. Attachments are only ever downloaded.
 */
export function MailboxMessageView({ mailbox, messageId, onBack }: MailboxMessageViewProps) {
  const urlResolvers = useBaseUrlResolvers();
  const accessToken = useAuthAccessToken();

  const [message, setMessage] = useState<Nullable<MailboxMessageDetail>>(null);
  const [error, setError] = useState<Nullable<string>>(null);
  const [showHtml, setShowHtml] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const apiBaseUrl = urlResolvers.getApiUrl();

    fetchMailboxMessage(mailbox, messageId, apiBaseUrl, accessToken)
      .then((loaded) => {
        if (cancelled) {
          return;
        }

        setMessage(loaded);

        if (!loaded.read) {
          setMailboxMessageRead(mailbox, messageId, true, apiBaseUrl, accessToken).catch(() => undefined);
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(`Failed to load the message: ${loadError}`);
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mailbox, messageId]);

  const run = async (label: string, action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (actionError) {
      setError(`Failed to ${label}: ${actionError}`);
    } finally {
      setBusy(false);
    }
  };

  const onMarkUnread = () =>
    run('mark the message unread', async () => {
      await setMailboxMessageRead(mailbox, messageId, false, urlResolvers.getApiUrl(), accessToken);
      onBack();
    });

  const onDelete = () =>
    run('delete the message', async () => {
      await deleteMailboxMessage(mailbox, messageId, urlResolvers.getApiUrl(), accessToken);
      onBack();
    });

  // The link is signed to download, never to open: it is followed in a new tab so this page stays put.
  const onDownload = (index: number) =>
    run('download the attachment', async () => {
      const url = await fetchMailboxAttachmentUrl(mailbox, messageId, index, urlResolvers.getApiUrl(), accessToken);
      window.open(url, '_blank', 'noopener,noreferrer');
    });

  return (
    <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Button onClick={onBack} startIcon={<ArrowBackIcon />}>
          Back
        </Button>
        <Box sx={{ flexGrow: 1 }} />
        <Button disabled={busy || !message} onClick={onMarkUnread}>
          Mark unread
        </Button>
        <Button color="error" disabled={busy || !message} onClick={() => setConfirmDelete(true)} startIcon={<DeleteIcon />}>
          Delete
        </Button>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {!message && !error && <CircularProgress />}

      {message && (
        <>
          <Typography variant="h5">{message.subject || '(no subject)'}</Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography>
                <strong>From:</strong> {formatMailboxAddresses(message.from) || '(none given)'}
              </Typography>
              <MailboxSenderChip authentication={message.authentication} />
            </Box>
            <Typography>
              <strong>To:</strong> {formatMailboxAddresses(message.to) || message.recipients.join(', ')}
            </Typography>
            {message.cc.length > 0 && (
              <Typography>
                <strong>Cc:</strong> {formatMailboxAddresses(message.cc)}
              </Typography>
            )}
            {message.replyTo.length > 0 && (
              <Typography>
                <strong>Reply to:</strong> {formatMailboxAddresses(message.replyTo)}
              </Typography>
            )}
            <Typography color="text.secondary">Received {new Date(message.receivedAt).toLocaleString()}</Typography>
          </Box>

          {!isMailboxSenderVerified(message.authentication) && (
            <Alert severity="warning">
              The mail provider could not confirm this message came from the address shown. Anyone can type any &quot;from&quot; address, so treat the
              sender as unknown.
            </Alert>
          )}

          {message.attachments.length > 0 && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {message.attachments.map((attachment) => (
                <Button
                  key={attachment.index}
                  disabled={busy}
                  onClick={() => onDownload(attachment.index)}
                  size="small"
                  startIcon={<AttachFileIcon />}
                  variant="outlined"
                >
                  {attachment.filename} ({Math.max(1, Math.round(attachment.sizeBytes / 1024))} KB)
                </Button>
              ))}
            </Box>
          )}

          {message.attachments.length > 0 && (
            <Alert severity="info">Attachments come from the sender and are not checked here. Only open one you were expecting.</Alert>
          )}

          {message.hasHtml && (
            <FormControlLabel
              control={<Switch checked={showHtml} onChange={(_event, checked) => setShowHtml(checked)} />}
              label="Show the formatted version (images and links are blocked)"
            />
          )}

          {showHtml && message.html ? (
            <Box
              component="iframe"
              // An empty sandbox is the strictest one: no scripts, no forms, no popups, no access to this page.
              sandbox=""
              srcDoc={toSandboxedHtmlDocument(message.html)}
              sx={{ border: 1, borderColor: 'divider', borderRadius: 1, minHeight: 480, width: '100%', bgcolor: '#fff' }}
              title="Formatted message"
            />
          ) : (
            <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 2, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
              {message.text ||
                (message.hasHtml ? 'This message has no plain text version. Switch on the formatted version to read it.' : '(empty message)')}
            </Box>
          )}
        </>
      )}

      <Dialog onClose={() => setConfirmDelete(false)} open={confirmDelete}>
        <DialogTitle>Delete this message?</DialogTitle>
        <DialogContent>
          <DialogContentText>The message and its attachments are deleted for good. This cannot be undone.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button
            color="error"
            disabled={busy}
            onClick={() => {
              setConfirmDelete(false);
              onDelete();
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
