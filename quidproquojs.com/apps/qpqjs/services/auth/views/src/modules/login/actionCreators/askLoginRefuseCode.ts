import { AskResponse, askStateDispatchEffect } from '@qpqjs/core';

import { LoginEffect } from '../effects/LoginEffect';
import { LoginRefuseCodeEffect } from '../effects/LoginRefuseCodeEffect';

/** The code was not accepted, and this is why. */
export function* askLoginRefuseCode(error: string): AskResponse<void> {
  yield* askStateDispatchEffect<LoginRefuseCodeEffect>(LoginEffect.RefuseCode, error);
}
