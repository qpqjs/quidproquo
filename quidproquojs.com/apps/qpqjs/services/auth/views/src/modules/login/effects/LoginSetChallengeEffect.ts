import { Effect } from '@qpqjs/core';

import { LoginChallenge } from '../types/LoginChallenge';
import { LoginEffect } from './LoginEffect';

/** The password was right, and a code is needed too. */
export type LoginSetChallengeEffect = Effect<LoginEffect.SetChallenge, LoginChallenge>;
