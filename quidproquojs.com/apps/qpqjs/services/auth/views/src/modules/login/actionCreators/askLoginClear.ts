import { AskResponse, askStateDispatchEffect } from '@qpqjs/core';

import { LoginClearEffect } from '../effects/LoginClearEffect';
import { LoginEffect } from '../effects/LoginEffect';

/** The visitor signed out. */
export function* askLoginClear(): AskResponse<void> {
  yield* askStateDispatchEffect<LoginClearEffect>(LoginEffect.Clear);
}
