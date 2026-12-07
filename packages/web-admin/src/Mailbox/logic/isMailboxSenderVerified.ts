import { EmailMessageAuthentication } from '@qpqjs/webserver';

/**
 * Whether the mail provider's checks back up the "from" address. DMARC is the check that ties
 * the visible sender to the checks, so a pass there is enough; without a DMARC verdict both
 * SPF and DKIM must pass. Anything else is shown as unverified.
 */
export const isMailboxSenderVerified = ({ spf, dkim, dmarc }: EmailMessageAuthentication): boolean =>
  dmarc ? dmarc === 'pass' : spf === 'pass' && dkim === 'pass';
