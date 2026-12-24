import { SignedInUser } from '@qpqjs/auth-models';
import { Effect } from '@qpqjs/core';

import { LoginEffect } from './LoginEffect';

/** The server said who the tokens are for. */
export type LoginSetUserEffect = Effect<LoginEffect.SetUser, SignedInUser>;
