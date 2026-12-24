import { LoginState } from '../types/LoginState';
import { LoginStatus } from '../types/LoginStatus';

/** Signed out, with nothing kept. */
export const createInitialLoginState = (): LoginState => ({
  status: LoginStatus.SignedOut,
  authenticationInfo: null,
  challenge: null,
  user: null,
  usedPassword: false,
  error: null,
});
