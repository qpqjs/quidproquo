import { requestWorkOs } from './requestWorkOs';

/** Starts a challenge for an authenticator the user already has, and answers its id. */
export const createWorkOsChallenge = async (apiKey: string, factorId: string): Promise<string> => {
  const { id } = await requestWorkOs<{ id: string }>(apiKey, 'POST', `/auth/factors/${encodeURIComponent(factorId)}/challenge`, {});

  return id;
};
