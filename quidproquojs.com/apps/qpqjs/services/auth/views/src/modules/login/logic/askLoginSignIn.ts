import { SignedInUser } from '@qpqjs/auth-models';
import { AskResponse, AuthenticateUserChallenge, AuthenticateUserResponse, ErrorTypeEnum, QPQError } from '@qpqjs/core';

import { askLoginFail } from '../actionCreators/askLoginFail';
import { askLoginSetTokens } from '../actionCreators/askLoginSetTokens';
import { askLoginSetUser } from '../actionCreators/askLoginSetUser';
import { askLoginStart } from '../actionCreators/askLoginStart';
import { askAuthRequest } from '../transport/askAuthRequest';
import { getSignInErrorMessage } from './getSignInErrorMessage';
import { isSuccessfulResponse } from './isSuccessfulResponse';

/** Signs in, then asks the server who that is, which also proves the new access token is accepted. The password is never put in state. */
export function* askLoginSignIn(email: string, password: string): AskResponse<void> {
  yield* askLoginStart();

  const login = yield* askAuthRequest<AuthenticateUserResponse & Partial<QPQError>>('POST', '/login', { body: { username: email, password } });
  const errorType = login?.data?.errorType;

  if (!isSuccessfulResponse(login)) {
    return yield* askLoginFail(getSignInErrorMessage(errorType));
  }

  const { challenge, authenticationInfo } = login.data;

  if (challenge !== AuthenticateUserChallenge.NONE || !authenticationInfo) {
    return yield* askLoginFail(getSignInErrorMessage(ErrorTypeEnum.NotImplemented));
  }

  yield* askLoginSetTokens(authenticationInfo);

  const me = yield* askAuthRequest<SignedInUser>('GET', '/v1/me', { accessToken: authenticationInfo.accessToken });

  if (!isSuccessfulResponse(me)) {
    return yield* askLoginFail(getSignInErrorMessage());
  }

  yield* askLoginSetUser(me.data);
}
