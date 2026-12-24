import { sign } from 'jsonwebtoken';

import { workOsTestKeys } from './workOsTestKeys';

/** Signs an access token like the ones WorkOS issues, good for five minutes unless told otherwise. */
export const buildWorkOsAccessToken = (claims: Record<string, unknown> = {}, privateKey: string = workOsTestKeys.privateKey): string => {
  const now = Math.floor(Date.now() / 1000);

  return sign({ sub: 'user_1', sid: 'session_1', client_id: 'client_1', auth_time: now, iat: now, exp: now + 300, ...claims }, privateKey, {
    algorithm: 'RS256',
    keyid: 'key_1',
  });
};
