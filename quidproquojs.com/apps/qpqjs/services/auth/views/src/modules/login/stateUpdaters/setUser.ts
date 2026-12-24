import { SignedInUser } from '@qpqjs/auth-models';

import { LoginState } from '../types/LoginState';
import { LoginStatus } from '../types/LoginStatus';

/** Finishes a sign in. */
export const setUser = (state: LoginState, user: SignedInUser): LoginState => ({ ...state, status: LoginStatus.SignedIn, challenge: null, user });
