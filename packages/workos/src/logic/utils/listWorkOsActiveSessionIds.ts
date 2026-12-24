import { WorkOsList, WorkOsSession } from '../types';
import { requestWorkOs } from './requestWorkOs';

/** The ids of every session a user still has open, across all pages. */
export const listWorkOsActiveSessionIds = async (apiKey: string, userId: string): Promise<string[]> => {
  const sessionIds: string[] = [];
  let after: string | null | undefined;

  do {
    const query = new URLSearchParams({ limit: '100', ...(after ? { after } : {}) });
    const page = await requestWorkOs<WorkOsList<WorkOsSession>>(
      apiKey,
      'GET',
      `/user_management/users/${encodeURIComponent(userId)}/sessions?${query.toString()}`,
    );

    // A session with no status is kept: revoking one too many is safe, missing one is not.
    sessionIds.push(...page.data.filter(({ status }) => status === undefined || status === 'active').map(({ id }) => id));
    after = page.list_metadata?.after;
  } while (after);

  return sessionIds;
};
