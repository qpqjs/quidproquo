import { ACCESS_TOKEN_DISPLAY_NAME_CLAIM } from '@qpqjs/core';

/** The claims this package reads from a WorkOS access token. Nothing is certain to be there until the token is checked. */
export type WorkOsAccessTokenClaims = {
  sub?: string;
  sid?: string;
  client_id?: string;
  exp?: number;
  iat?: number;
  auth_time?: number;
  sub_profile?: string;
  sub_type?: string;
  /** Only there when the environment's JWT template adds it. */
  [ACCESS_TOKEN_DISPLAY_NAME_CLAIM]?: string;
};
