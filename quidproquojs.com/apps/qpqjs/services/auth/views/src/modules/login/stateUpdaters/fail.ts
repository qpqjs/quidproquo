import { createInitialLoginState } from '../logic/createInitialLoginState';
import { LoginState } from '../types/LoginState';

/** Signs out, tokens included, and keeps the reason. */
export const fail = (_state: LoginState, error: string): LoginState => ({ ...createInitialLoginState(), error });
