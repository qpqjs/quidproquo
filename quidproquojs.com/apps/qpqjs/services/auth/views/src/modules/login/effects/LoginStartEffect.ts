import { Effect } from '@qpqjs/core';

import { LoginEffect } from './LoginEffect';

/** A sign in was sent. */
export type LoginStartEffect = Effect<LoginEffect.Start>;
