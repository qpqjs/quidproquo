import { hkdfSync } from 'node:crypto';

/** The key that protects pending logins, worked out from the API key so there is no second secret to look after. */
export const getPendingLoginKey = (apiKey: string, clientId: string): Buffer =>
  Buffer.from(hkdfSync('sha256', apiKey, clientId, 'qpq-workos-pending-login', 32));
