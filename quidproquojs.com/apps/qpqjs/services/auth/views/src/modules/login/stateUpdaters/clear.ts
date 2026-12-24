import { createInitialLoginState } from '../logic/createInitialLoginState';
import { LoginState } from '../types/LoginState';

/** Signs out. */
export const clear = (): LoginState => createInitialLoginState();
