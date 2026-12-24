/** The part of a newly enrolled authenticator this package reads. */
export type WorkOsAuthenticationFactor = {
  authentication_factor: { totp: { secret: string } };
  authentication_challenge: { id: string };
};
