import { AuthenticationInfo, Effect } from '@qpqjs/core';

import { LoginEffect } from './LoginEffect';

/** The server issued tokens, by a sign in or a refresh. */
export type LoginSetTokensEffect = Effect<LoginEffect.SetTokens, AuthenticationInfo>;
