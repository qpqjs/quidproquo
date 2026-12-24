import { WorkOsAccessTokenClaims } from '../types';

type WorkOsUserAccessTokenClaims = WorkOsAccessTokenClaims & Required<Pick<WorkOsAccessTokenClaims, 'sub' | 'sid' | 'exp'>>;

/**
 * Whether verified claims are a user's access token for this client id. A good signature is not enough: WorkOS signs
 * other kinds of token (agents, widgets) with the same keys, and every application in an environment shares them.
 */
export const isWorkOsUserAccessToken = (claims: WorkOsAccessTokenClaims, clientId: string): claims is WorkOsUserAccessTokenClaims =>
  claims.client_id === clientId &&
  typeof claims.sub === 'string' &&
  typeof claims.sid === 'string' &&
  typeof claims.exp === 'number' &&
  typeof claims.auth_time === 'number' &&
  (claims.sub_profile === undefined || claims.sub_profile === 'user') &&
  claims.sub_type === undefined;
