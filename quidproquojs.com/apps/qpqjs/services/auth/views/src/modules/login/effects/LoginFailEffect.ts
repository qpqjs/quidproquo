import { Effect } from '@qpqjs/core';

import { LoginEffect } from './LoginEffect';

/** The visitor is signed out, and this is why. */
export type LoginFailEffect = Effect<LoginEffect.Fail, string>;
