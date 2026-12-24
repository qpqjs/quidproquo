import { Effect } from '@qpqjs/core';

import { LoginEffect } from './LoginEffect';

/** The code was not accepted, and this is why. The visitor can try another. */
export type LoginRefuseCodeEffect = Effect<LoginEffect.RefuseCode, string>;
