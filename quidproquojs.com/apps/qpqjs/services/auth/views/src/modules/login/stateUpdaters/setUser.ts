import { LoginState } from '../types/LoginState';
import { LoginStatus } from '../types/LoginStatus';
import { SignedIn } from '../types/SignedIn';

/** Finishes a sign in. */
export const setUser = (state: LoginState, { user, usedPassword }: SignedIn): LoginState => ({
  ...state,
  status: LoginStatus.SignedIn,
  challenge: null,
  user,
  usedPassword,
});
