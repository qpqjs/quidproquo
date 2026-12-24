import { createDecipheriv } from 'node:crypto';

import { WorkOsPendingLogin } from '../types';
import { getPendingLoginKey } from './getPendingLoginKey';
import { InvalidPendingLoginError } from './InvalidPendingLoginError';

const IV_BYTES = 12;
const TAG_BYTES = 16;

const decrypt = (apiKey: string, clientId: string, session: string): WorkOsPendingLogin => {
  const sealed = Buffer.from(session, 'base64url');
  const decipher = createDecipheriv('aes-256-gcm', getPendingLoginKey(apiKey, clientId), sealed.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES });
  decipher.setAuthTag(sealed.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));

  return JSON.parse(Buffer.concat([decipher.update(sealed.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]).toString('utf8'));
};

/** Reads back a `session` value made by `sealPendingLogin`. Throws `InvalidPendingLogin` when it was changed or is too old. */
export const openPendingLogin = (apiKey: string, clientId: string, session: string): WorkOsPendingLogin => {
  let pendingLogin: WorkOsPendingLogin;

  try {
    pendingLogin = decrypt(apiKey, clientId, session);
  } catch {
    throw new InvalidPendingLoginError();
  }

  if (pendingLogin.expiresAt <= Date.now()) {
    throw new InvalidPendingLoginError();
  }

  return pendingLogin;
};
