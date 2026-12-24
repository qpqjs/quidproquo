import { LoginState } from '../types/LoginState';
import { LoginStatus } from '../types/LoginStatus';

/** Asks for the code again, and keeps the reason. */
export const refuseCode = (state: LoginState, error: string): LoginState => ({ ...state, status: LoginStatus.NeedsCode, error });
