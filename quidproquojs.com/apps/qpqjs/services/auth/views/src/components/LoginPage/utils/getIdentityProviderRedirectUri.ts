/** Where an identity provider sends the browser back to. Each address this can answer has to be listed in the WorkOS dashboard. */
export const getIdentityProviderRedirectUri = (): string => `${window.location.origin}/login/callback`;
