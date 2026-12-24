import { AskResponse } from '@qpqjs/core';

import { askAuthRequest } from '../transport/askAuthRequest';
import { isSuccessfulResponse } from './isSuccessfulResponse';

/** Asks for a password reset email. Answers whether the request went through, which says nothing about whether the account exists. */
export function* askLoginForgotPassword(email: string): AskResponse<boolean> {
  return isSuccessfulResponse(yield* askAuthRequest('POST', '/forgotPassword', { body: { username: email } }));
}
