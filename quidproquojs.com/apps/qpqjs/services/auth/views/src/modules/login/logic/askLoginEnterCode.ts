import { AskResponse, askStateRead, askUserDirectoryRespondToAuthChallenge, AuthenticateUserResponse, QPQError } from '@qpqjs/core';

import { askLoginFail } from '../actionCreators/askLoginFail';
import { askLoginRefuseCode } from '../actionCreators/askLoginRefuseCode';
import { askLoginStart } from '../actionCreators/askLoginStart';
import { askAuthRequest } from '../transport/askAuthRequest';
import { LoginState } from '../types/LoginState';
import { askLoginFinish } from './askLoginFinish';
import { isSuccessfulResponse } from './isSuccessfulResponse';

const { errorType } = askUserDirectoryRespondToAuthChallenge;

/** Sends the code from the authenticator app. A wrong one can be tried again; a sign in that took too long starts over. */
export function* askLoginEnterCode(mfaCode: string): AskResponse<void> {
  const { challenge } = yield* askStateRead<LoginState>('');

  if (!challenge) {
    return;
  }

  yield* askLoginStart();

  const response = yield* askAuthRequest<AuthenticateUserResponse & Partial<QPQError>>('POST', '/challenge', {
    // The route wants an email, but the session already says who this is, and an identity provider login may not have told us it.
    body: { email: challenge.email || 'unknown', session: challenge.session, challenge: challenge.challenge, mfaCode },
  });

  const refusal = response?.data?.errorType;

  if (isSuccessfulResponse(response)) {
    return yield* askLoginFinish(response, challenge.usedPassword, challenge.email);
  }

  switch (refusal) {
    case errorType.InvalidCode:
    case errorType.ExpiredCode:
      return yield* askLoginRefuseCode('That code was not right. Try the next one your app shows.');

    case errorType.LimitExceeded:
      return yield* askLoginRefuseCode('Too many tries. Wait a minute, then try again.');

    case errorType.Unauthorized:
      return yield* askLoginFail('That took too long. Log in again.');

    default:
      return yield* askLoginRefuseCode('That did not work. Try again in a minute.');
  }
}
