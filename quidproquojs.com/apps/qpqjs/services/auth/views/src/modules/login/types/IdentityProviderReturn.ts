import { IdentityProviderSignIn, Nullable } from '@qpqjs/core';

/** What a browser has when it comes back from an identity provider: the address it came back with, and what was kept when it left. */
export type IdentityProviderReturn = {
  code: Nullable<string>;
  state: Nullable<string>;
  started: Nullable<Pick<IdentityProviderSignIn, 'state' | 'codeVerifier'>>;
  redirectUri: string;
};
