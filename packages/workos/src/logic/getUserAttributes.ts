import { Nullable, UserAttributes } from '@qpqjs/core';

import { findWorkOsUserByEmail } from './utils/findWorkOsUserByEmail';
import { getWorkOsUserById } from './utils/getWorkOsUserById';
import { toUserAttributes } from './utils/toUserAttributes';

/**
 * Looks a user up by username. The username in a token is the WorkOS user id, but callers also look people up by the
 * email they sign in with. An unknown email is null; an unknown id throws `WorkOsHttp404`.
 */
export const getUserAttributes = async (apiKey: string, username: string): Promise<Nullable<UserAttributes>> => {
  const user = username.includes('@') ? await findWorkOsUserByEmail(apiKey, username) : await getWorkOsUserById(apiKey, username);

  return user ? toUserAttributes(user) : null;
};
