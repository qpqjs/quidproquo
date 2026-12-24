import { AskResponse, askStateRead, Nullable, QPQError } from '@qpqjs/core';

import { askAuthRequest } from '../transport/askAuthRequest';
import { LoginState } from '../types/LoginState';
import { getNewPasswordErrorMessage } from './getNewPasswordErrorMessage';
import { isSuccessfulResponse } from './isSuccessfulResponse';

/** Changes the visitor's password. Answers null when it worked, and what to tell them when it did not. */
export function* askLoginChangePassword(oldPassword: string, newPassword: string): AskResponse<Nullable<string>> {
  const { authenticationInfo } = yield* askStateRead<LoginState>('');

  const response = yield* askAuthRequest<Partial<QPQError>>('POST', '/changePassword', {
    body: { oldPassword, newPassword },
    accessToken: authenticationInfo?.accessToken,
  });

  const errorType = response?.data?.errorType;

  return isSuccessfulResponse(response) ? null : getNewPasswordErrorMessage(errorType);
}
