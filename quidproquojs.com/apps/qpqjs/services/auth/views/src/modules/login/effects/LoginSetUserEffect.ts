import { Effect } from '@qpqjs/core';

import { SignedIn } from '../types/SignedIn';
import { LoginEffect } from './LoginEffect';

/** The server said who the tokens are for. */
export type LoginSetUserEffect = Effect<LoginEffect.SetUser, SignedIn>;
