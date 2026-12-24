import { WorkOsUser } from '../types';
import { requestWorkOs } from './requestWorkOs';

/** Fetches one user. Throws `WorkOsHttp404` when there is no such user. */
export const getWorkOsUserById = (apiKey: string, userId: string): Promise<WorkOsUser> =>
  requestWorkOs<WorkOsUser>(apiKey, 'GET', `/user_management/users/${encodeURIComponent(userId)}`);
