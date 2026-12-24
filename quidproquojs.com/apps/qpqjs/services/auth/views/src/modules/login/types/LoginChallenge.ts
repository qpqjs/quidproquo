import { AuthenticateUserChallenge } from '@qpqjs/core';

/** A sign in that waits for a code from an authenticator app. `secretCode` is only there when the app has to be set up first. */
export type LoginChallenge = {
  challenge: AuthenticateUserChallenge.SOFTWARE_TOKEN_MFA | AuthenticateUserChallenge.MFA_SETUP;
  session: string;
  email: string;
  usedPassword: boolean;
  secretCode?: string;
};
