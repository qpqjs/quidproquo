import { AskResponse, askStateDispatchEffect } from '@qpqjs/core';

import { LoginEffect } from '../effects/LoginEffect';
import { LoginSetChallengeEffect } from '../effects/LoginSetChallengeEffect';
import { LoginChallenge } from '../types/LoginChallenge';

/** The password was right, and a code is needed too. */
export function* askLoginSetChallenge(challenge: LoginChallenge): AskResponse<void> {
  yield* askStateDispatchEffect<LoginSetChallengeEffect>(LoginEffect.SetChallenge, challenge);
}
