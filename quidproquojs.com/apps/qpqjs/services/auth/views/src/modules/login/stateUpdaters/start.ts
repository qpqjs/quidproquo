import { LoginState } from '../types/LoginState';
import { LoginStatus } from '../types/LoginStatus';

/** Shows the form as busy and drops the last error. */
export const start = (state: LoginState): LoginState => ({ ...state, status: LoginStatus.SigningIn, error: null });
