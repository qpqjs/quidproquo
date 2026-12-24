import { SignedInUser } from '@qpqjs/auth-models';
import { AskResponse, askStateDispatchEffect } from '@qpqjs/core';

import { LoginEffect } from '../effects/LoginEffect';
import { LoginSetUserEffect } from '../effects/LoginSetUserEffect';

/** The server said who the tokens are for. */
export function* askLoginSetUser(user: SignedInUser): AskResponse<void> {
  yield* askStateDispatchEffect<LoginSetUserEffect>(LoginEffect.SetUser, user);
}
