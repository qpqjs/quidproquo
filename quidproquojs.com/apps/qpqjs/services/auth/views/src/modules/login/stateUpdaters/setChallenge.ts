import { createInitialLoginState } from '../logic/createInitialLoginState';
import { LoginChallenge } from '../types/LoginChallenge';
import { LoginState } from '../types/LoginState';
import { LoginStatus } from '../types/LoginStatus';

/** Waits for a code. */
export const setChallenge = (_state: LoginState, challenge: LoginChallenge): LoginState => ({
  ...createInitialLoginState(),
  status: LoginStatus.NeedsCode,
  challenge,
});
