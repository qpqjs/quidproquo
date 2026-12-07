import { AskResponse } from '@qpqjs/core';
import { askDnsResolveHosts } from '@qpqjs/webserver';

/**
 * The full addresses a mailbox keeps mail for: each of its root addresses at the site root of
 * every root, as it resolves in this environment (`support@development.example.com`),
 * lower-cased.
 */
export function* askMailboxAddresses(rootAddresses: string[]): AskResponse<string[]> {
  const siteHosts = yield* askDnsResolveHosts();

  return siteHosts.flatMap((host) => rootAddresses.map((address) => `${address.trim()}@${host}`.toLowerCase()));
}
