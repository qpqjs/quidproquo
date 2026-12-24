/**
 * Where to send a browser to log in with an identity provider. Keep `state` and `codeVerifier` in that browser until it
 * comes back: `state` has to match the one it comes back with, and `codeVerifier` goes with the code to finish the login.
 */
export type IdentityProviderSignIn = {
  url: string;
  state: string;
  codeVerifier: string;
};
