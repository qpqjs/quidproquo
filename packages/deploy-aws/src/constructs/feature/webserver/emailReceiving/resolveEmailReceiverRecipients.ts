import { QPQConfig } from '@qpqjs/core';
import { EmailReceiverQPQWebServerConfigSetting } from '@qpqjs/webserver';

import { resolveEmailReceivingHosts } from './resolveEmailReceivingHosts';
import { resolveEmailRootReceivingHosts } from './resolveEmailRootReceivingHosts';

/**
 * What a receiver's mail rule matches: the receiving host of every root (any address there),
 * then each of the receiver's root addresses at the site root of every root. Throws when the
 * receiver names root addresses but the app's receiving domain does not receive at the root,
 * because the rule would then match mail that is never routed to it.
 */
export const resolveEmailReceiverRecipients = (qpqConfig: QPQConfig, receiver: EmailReceiverQPQWebServerConfigSetting): string[] => {
  const hosts = resolveEmailReceivingHosts(qpqConfig).map(({ host }) => host);
  const rootHosts = resolveEmailRootReceivingHosts(qpqConfig).map(({ host }) => host);

  if (receiver.rootAddresses.length > 0 && hosts.length > 0 && rootHosts.length === 0) {
    throw new Error(
      `Email receiver "${receiver.name}" has root addresses but the receiving domain does not receive at the root: declare defineEmailReceivingDomain with { receiveAtRoot: true }, here and in the bootstrap config`,
    );
  }

  const rootRecipients = rootHosts.flatMap((host) => receiver.rootAddresses.map((address) => `${address}@${host}`.toLowerCase()));

  return [...hosts, ...rootRecipients];
};
