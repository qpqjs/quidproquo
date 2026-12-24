import { AskResponse, askStateDispatchEffect } from '@qpqjs/core';

import { LoginEffect } from '../effects/LoginEffect';
import { LoginStartEffect } from '../effects/LoginStartEffect';

/** A sign in was sent. */
export function* askLoginStart(): AskResponse<void> {
  yield* askStateDispatchEffect<LoginStartEffect>(LoginEffect.Start);
}
