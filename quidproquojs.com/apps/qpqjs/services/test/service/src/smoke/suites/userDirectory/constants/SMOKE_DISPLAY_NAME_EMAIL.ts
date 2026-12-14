/**
 * The one user the display name test signs in as. Reused by every run (there is no delete user
 * action), with a fresh password each time. Created with its email already verified and with every
 * message suppressed, so nothing is ever sent to this address.
 */
export const SMOKE_DISPLAY_NAME_EMAIL = 'smoke-display-name@example.com';
