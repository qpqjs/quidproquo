import { AskResponse, askStateRead } from '@qpqjs/core';

import { askLoginClear } from '../actionCreators/askLoginClear';
import { askAuthRequest } from '../transport/askAuthRequest';
import { LoginState } from '../types/LoginState';

/** Forgets the tokens straight away, then ends the session on the server. */
export function* askLoginSignOut(): AskResponse<void> {
  const { authenticationInfo } = yield* askStateRead<LoginState>('');

  yield* askLoginClear();

  if (authenticationInfo?.refreshToken) {
    yield* askAuthRequest('POST', '/logout', { body: { refreshToken: authenticationInfo.refreshToken } });
  }
}
