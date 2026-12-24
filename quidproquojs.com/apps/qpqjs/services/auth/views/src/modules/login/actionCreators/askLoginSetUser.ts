import { AskResponse, askStateDispatchEffect } from '@qpqjs/core';

import { LoginEffect } from '../effects/LoginEffect';
import { LoginSetUserEffect } from '../effects/LoginSetUserEffect';
import { SignedIn } from '../types/SignedIn';

/** The server said who the tokens are for. */
export function* askLoginSetUser(signedIn: SignedIn): AskResponse<void> {
  yield* askStateDispatchEffect<LoginSetUserEffect>(LoginEffect.SetUser, signedIn);
}
