import { Effect } from '@qpqjs/core';

import { LoginEffect } from './LoginEffect';

/** The visitor signed out. */
export type LoginClearEffect = Effect<LoginEffect.Clear>;
