import { IdentityProviderSignIn, Nullable } from '@qpqjs/core';

type StartedIdentityProviderSignIn = Pick<IdentityProviderSignIn, 'state' | 'codeVerifier'>;

const STORAGE_KEY = 'qpqjs-identity-provider-sign-in';

/** Keeps what is needed to finish, in this tab only, while the browser is away at the identity provider. */
export const keepStartedIdentityProviderSignIn = ({ state, codeVerifier }: StartedIdentityProviderSignIn): void =>
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ state, codeVerifier }));

/** Takes back what was kept. It works once. */
export const takeStartedIdentityProviderSignIn = (): Nullable<StartedIdentityProviderSignIn> => {
  const kept = window.sessionStorage.getItem(STORAGE_KEY);
  window.sessionStorage.removeItem(STORAGE_KEY);

  return kept ? JSON.parse(kept) : null;
};
