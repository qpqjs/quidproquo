import { AskResponse, askStateRead, askUserDirectoryRefreshToken, AuthenticateUserResponse, QPQError } from '@qpqjs/core';

import { askLoginFail } from '../actionCreators/askLoginFail';
import { askLoginSetTokens } from '../actionCreators/askLoginSetTokens';
import { askAuthRequest } from '../transport/askAuthRequest';
import { LoginState } from '../types/LoginState';
import { isSuccessfulResponse } from './isSuccessfulResponse';

/** Swaps the refresh token for new tokens. Only a refusal signs the visitor out: a dropped connection or a busy server does not. */
export function* askLoginRefresh(): AskResponse<void> {
  const { authenticationInfo } = yield* askStateRead<LoginState>('');

  if (!authenticationInfo?.refreshToken) {
    return;
  }

  const refreshed = yield* askAuthRequest<AuthenticateUserResponse & Partial<QPQError>>('POST', '/refreshToken', {
    body: { refreshToken: authenticationInfo.refreshToken },
    accessToken: authenticationInfo.accessToken,
  });

  // The visitor may have signed out while this was on its way. Their tokens must not come back.
  const current = yield* askStateRead<LoginState>('');
  if (current.authenticationInfo?.refreshToken !== authenticationInfo.refreshToken) {
    return;
  }

  if (isSuccessfulResponse(refreshed) && refreshed.data.authenticationInfo) {
    return yield* askLoginSetTokens(refreshed.data.authenticationInfo);
  }

  if (refreshed?.data?.errorType === askUserDirectoryRefreshToken.errorType.Unauthorized) {
    yield* askLoginFail('You have been signed out. Sign in again to carry on.');
  }
}
