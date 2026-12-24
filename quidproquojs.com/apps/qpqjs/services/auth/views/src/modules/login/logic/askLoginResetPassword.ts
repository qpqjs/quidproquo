import { AskResponse, AuthenticateUserResponse, QPQError } from '@qpqjs/core';

import { askLoginFail } from '../actionCreators/askLoginFail';
import { askLoginStart } from '../actionCreators/askLoginStart';
import { askAuthRequest } from '../transport/askAuthRequest';
import { askLoginFinish } from './askLoginFinish';
import { getNewPasswordErrorMessage } from './getNewPasswordErrorMessage';
import { isSuccessfulResponse } from './isSuccessfulResponse';

/** Sets a new password with the token from a reset link, and signs in. */
export function* askLoginResetPassword(token: string, password: string): AskResponse<void> {
  yield* askLoginStart();

  const response = yield* askAuthRequest<AuthenticateUserResponse & Partial<QPQError>>('POST', '/forgotPassword/confirm', {
    body: { code: token, password },
  });

  const errorType = response?.data?.errorType;

  return isSuccessfulResponse(response) ? yield* askLoginFinish(response, true) : yield* askLoginFail(getNewPasswordErrorMessage(errorType));
}
