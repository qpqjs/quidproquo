import { AskResponse, askStateDispatchEffect, AuthenticationInfo } from '@qpqjs/core';

import { LoginEffect } from '../effects/LoginEffect';
import { LoginSetTokensEffect } from '../effects/LoginSetTokensEffect';

/** The server issued tokens, by a sign in or a refresh. */
export function* askLoginSetTokens(authenticationInfo: AuthenticationInfo): AskResponse<void> {
  yield* askStateDispatchEffect<LoginSetTokensEffect>(LoginEffect.SetTokens, authenticationInfo);
}
