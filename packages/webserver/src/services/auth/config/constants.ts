// The auth system stores its user directory name as a global so the bundled
// handler stories can resolve it at runtime (mirrors the `qpq-serviceNames`
// pattern). One auth directory per service deployment.
export const AUTH_USER_DIRECTORY_GLOBAL_KEY = 'qpq-auth-user-directory';

/** The identity providers `defineAuthSystem` allows logging in with, for the sign in routes to check against. */
export const AUTH_IDENTITY_PROVIDERS_GLOBAL_KEY = 'qpq-auth-identity-providers';
