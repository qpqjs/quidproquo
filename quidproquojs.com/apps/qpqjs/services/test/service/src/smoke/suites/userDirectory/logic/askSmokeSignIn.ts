import {
  AskResponse,
  askUserDirectoryAuthenticateUser,
  askUserDirectoryDecodeAccessToken,
  AuthenticateUserChallenge,
  DecodedAccessToken,
} from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { SMOKE_USER_DIRECTORY } from '../constants/SMOKE_USER_DIRECTORY';

/** Signs in to the smoke user directory with the given login and password, and returns the verified, decoded access token. */
export function* askSmokeSignIn(login: string, password: string): AskResponse<DecodedAccessToken> {
  const signIn = yield* askUserDirectoryAuthenticateUser(SMOKE_USER_DIRECTORY, false, login, password);

  yield* askSmokeAssert(signIn.challenge === AuthenticateUserChallenge.NONE, `signing in as [${login}] answered the challenge [${signIn.challenge}]`);

  const accessToken = signIn.authenticationInfo?.accessToken;
  yield* askSmokeAssert(!!accessToken, `signing in as [${login}] returned no access token`);

  return yield* askUserDirectoryDecodeAccessToken(SMOKE_USER_DIRECTORY, false, accessToken!);
}
