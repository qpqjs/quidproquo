import { SignedInUser } from '@qpqjs/auth-models';
import { AskResponse, AssociateSoftwareTokenResult, AuthenticateUserChallenge, ErrorTypeEnum } from '@qpqjs/core';

import { askLoginFail } from '../actionCreators/askLoginFail';
import { askLoginSetChallenge } from '../actionCreators/askLoginSetChallenge';
import { askLoginSetTokens } from '../actionCreators/askLoginSetTokens';
import { askLoginSetUser } from '../actionCreators/askLoginSetUser';
import { askAuthRequest } from '../transport/askAuthRequest';
import { LoginResponse } from '../types/LoginResponse';
import { getSignInErrorMessage } from './getSignInErrorMessage';
import { isSuccessfulResponse } from './isSuccessfulResponse';

/**
 * Carries on from any step of signing in. Tokens sign the visitor in, once the server has said who they are for, which
 * also proves it accepts them. A second factor asks for a code. Anything else signs them out and says why.
 */
export function* askLoginFinish(response: LoginResponse, usedPassword: boolean, knownEmail = ''): AskResponse<void> {
  const errorType = response?.data?.errorType;

  if (!isSuccessfulResponse(response)) {
    return yield* askLoginFail(getSignInErrorMessage(errorType));
  }

  const { challenge, challengeParameters, session, authenticationInfo } = response.data;
  const email = challengeParameters?.email ?? knownEmail;

  if (challenge === AuthenticateUserChallenge.SOFTWARE_TOKEN_MFA && session) {
    return yield* askLoginSetChallenge({ challenge, session, email, usedPassword });
  }

  if (challenge === AuthenticateUserChallenge.MFA_SETUP && session) {
    const setup = yield* askAuthRequest<AssociateSoftwareTokenResult>('POST', '/associateSoftwareToken', { body: { session } });

    return isSuccessfulResponse(setup)
      ? yield* askLoginSetChallenge({ challenge, session: setup.data.session, email, usedPassword, secretCode: setup.data.secretCode })
      : yield* askLoginFail(getSignInErrorMessage());
  }

  if (challenge !== AuthenticateUserChallenge.NONE || !authenticationInfo) {
    return yield* askLoginFail(getSignInErrorMessage(ErrorTypeEnum.NotImplemented));
  }

  yield* askLoginSetTokens(authenticationInfo);

  const me = yield* askAuthRequest<SignedInUser>('GET', '/v1/me', { accessToken: authenticationInfo.accessToken });

  if (!isSuccessfulResponse(me)) {
    return yield* askLoginFail(getSignInErrorMessage());
  }

  yield* askLoginSetUser({ user: me.data, usedPassword });
}
