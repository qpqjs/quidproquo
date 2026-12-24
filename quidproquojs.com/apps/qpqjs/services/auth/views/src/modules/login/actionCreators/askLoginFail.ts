import { AskResponse, askStateDispatchEffect } from '@qpqjs/core';

import { LoginEffect } from '../effects/LoginEffect';
import { LoginFailEffect } from '../effects/LoginFailEffect';

/** The visitor is signed out, and this is why. */
export function* askLoginFail(error: string): AskResponse<void> {
  yield* askStateDispatchEffect<LoginFailEffect>(LoginEffect.Fail, error);
}
