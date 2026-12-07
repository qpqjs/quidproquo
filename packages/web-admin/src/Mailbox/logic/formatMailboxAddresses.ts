import { EmailMessageAddress } from '@qpqjs/webserver';

/** Addresses as one line of text: `Ada <ada@example.org>, bob@example.org`. */
export const formatMailboxAddresses = (addresses: EmailMessageAddress[]): string =>
  addresses.map(({ name, address }) => (name ? `${name} <${address}>` : address)).join(', ');
