import { EmailMessageAuthentication } from '@qpqjs/webserver';

import { Chip, Tooltip } from '@mui/material';

import { isMailboxSenderVerified } from './logic';

type MailboxSenderChipProps = {
  authentication: EmailMessageAuthentication;
};

/** Says whether the provider's checks back up the "from" address, with the raw verdicts on hover. */
export function MailboxSenderChip({ authentication }: MailboxSenderChipProps) {
  const verified = isMailboxSenderVerified(authentication);
  const verdicts = `SPF ${authentication.spf ?? 'none'}, DKIM ${authentication.dkim ?? 'none'}, DMARC ${authentication.dmarc ?? 'none'}`;

  return (
    <Tooltip title={verdicts}>
      <Chip color={verified ? 'success' : 'warning'} label={verified ? 'Sender verified' : 'Sender not verified'} size="small" variant="outlined" />
    </Tooltip>
  );
}
