import { SignedInUser } from '@qpqjs/auth-models';
import { AuthenticationInfo, Nullable } from '@qpqjs/core';

import { LoginChallenge } from './LoginChallenge';
import { LoginStatus } from './LoginStatus';

/** The login area's state. Tokens live only here, in memory, never in browser storage: a page refresh signs the visitor out. */
export type LoginState = {
  status: LoginStatus;
  authenticationInfo: Nullable<AuthenticationInfo>;
  challenge: Nullable<LoginChallenge>;
  user: Nullable<SignedInUser>;
  /** Whether they signed in with a password, so they have one to change. */
  usedPassword: boolean;
  error: Nullable<string>;
};
