import { MailboxDefinition } from '@qpqjs/features';
import { useAuthAccessToken, useBaseUrlResolvers } from '@qpqjs/web-react';

import { useEffect, useState } from 'react';

import { fetchMailboxes } from '../logic';

/**
 * The mailboxes the admin service declares, or none. An app without the mailbox feature has no
 * such route, so a failed request simply means there is nothing to show.
 */
export function useMailboxes(): MailboxDefinition[] {
  const urlResolvers = useBaseUrlResolvers();
  const accessToken = useAuthAccessToken();

  const [mailboxes, setMailboxes] = useState<MailboxDefinition[]>([]);

  useEffect(() => {
    let cancelled = false;

    fetchMailboxes(urlResolvers.getApiUrl(), accessToken)
      .then((found) => {
        if (!cancelled && Array.isArray(found)) {
          setMailboxes(found);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  return mailboxes;
}
