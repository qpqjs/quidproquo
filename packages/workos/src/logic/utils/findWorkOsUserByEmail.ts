import { Nullable } from '@qpqjs/core';

import { WorkOsList, WorkOsUser } from '../types';
import { requestWorkOs } from './requestWorkOs';

/** The user with this email address, or null. */
export const findWorkOsUserByEmail = async (apiKey: string, email: string): Promise<Nullable<WorkOsUser>> => {
  const { data } = await requestWorkOs<WorkOsList<WorkOsUser>>(apiKey, 'GET', `/user_management/users?email=${encodeURIComponent(email)}`);

  return data[0] ?? null;
};
