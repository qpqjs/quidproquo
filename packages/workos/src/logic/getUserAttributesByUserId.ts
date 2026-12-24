import { UserAttributes } from '@qpqjs/core';

import { getWorkOsUserById } from './utils/getWorkOsUserById';
import { toUserAttributes } from './utils/toUserAttributes';

/** Looks a user up by their WorkOS user id. Throws `WorkOsHttp404` when there is no such user. */
export const getUserAttributesByUserId = async (apiKey: string, userId: string): Promise<UserAttributes> =>
  toUserAttributes(await getWorkOsUserById(apiKey, userId));
