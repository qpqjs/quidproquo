import { AuthenticationInfo } from '@qpqjs/core';

import { LoginState } from '../types/LoginState';

/** Keeps the tokens. Not signed in yet: that waits for the server to say who they are for. */
export const setTokens = (state: LoginState, authenticationInfo: AuthenticationInfo): LoginState => ({ ...state, authenticationInfo });
