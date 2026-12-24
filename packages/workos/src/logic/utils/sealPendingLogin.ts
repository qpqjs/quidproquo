import { createCipheriv, randomBytes } from 'node:crypto';

import { WorkOsPendingLogin } from '../types';
import { getPendingLoginKey } from './getPendingLoginKey';

/**
 * Encrypts a pending login into the `session` value the browser hands back. The browser can neither read it nor change
 * it, so it cannot swap in someone else's user id.
 */
export const sealPendingLogin = (apiKey: string, clientId: string, pendingLogin: WorkOsPendingLogin): string => {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getPendingLoginKey(apiKey, clientId), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(pendingLogin), 'utf8'), cipher.final()]);

  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
};
