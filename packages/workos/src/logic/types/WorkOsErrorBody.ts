/** The parts of a WorkOS error this package reads. The last three come with a login that needs another step. */
export type WorkOsErrorBody = {
  code?: string;
  error?: string;
  pending_authentication_token?: string;
  user?: { id: string; email?: string };
  authentication_factors?: { id: string; type?: string }[];
};
