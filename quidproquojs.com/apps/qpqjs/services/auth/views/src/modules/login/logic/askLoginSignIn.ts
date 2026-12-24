import { AskResponse, AuthenticateUserResponse } from '@qpqjs/core';

import { askLoginStart } from '../actionCreators/askLoginStart';
import { askAuthRequest } from '../transport/askAuthRequest';
import { askLoginFinish } from './askLoginFinish';

/** Signs in with an email and password. The password is never put in state. */
export function* askLoginSignIn(email: string, password: string): AskResponse<void> {
  yield* askLoginStart();

  const response = yield* askAuthRequest<AuthenticateUserResponse>('POST', '/login', { body: { username: email, password } });

  yield* askLoginFinish(response, true, email);
}
