import { askCatch, askGuidNew, AskResponse, askThrowError, askUserDirectoryCreateUser, askUserDirectorySetPassword } from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { SMOKE_DISPLAY_NAME_EMAIL } from '../constants/SMOKE_DISPLAY_NAME_EMAIL';
import { SMOKE_USER_DIRECTORY } from '../constants/SMOKE_USER_DIRECTORY';
import { askSmokeSignIn } from './askSmokeSignIn';

/**
 * A directory that signs in by email gives every user a generated username, so the email reaches a
 * token only through the pre token generation trigger's display name claim. If the trigger is
 * missing or broken, displayName falls back to that generated username and this test fails. If the
 * trigger throws, nobody can sign in at all, and this test fails at the first sign-in. Signing in
 * again in capitals must reach the same user: the pool matches the email without regard to case.
 */
export function* askRunUserDirectoryDisplayNameTest(): AskResponse<void> {
  // Meets the pool's password policy: 12 or more characters, upper and lower case, a digit and a symbol.
  const password = `Smoke-${yield* askGuidNew()}-Aa1!`;

  const created = yield* askCatch(
    askUserDirectoryCreateUser(SMOKE_USER_DIRECTORY, { email: SMOKE_DISPLAY_NAME_EMAIL, emailVerified: true, password }),
  );
  if (!created.success) {
    if (created.error.errorType !== askUserDirectoryCreateUser.errorType.Conflict) {
      return yield* askThrowError(created.error.errorType, created.error.errorText, created.error.errorStack);
    }

    // An earlier run made the user: give it this run's password.
    yield* askUserDirectorySetPassword(SMOKE_USER_DIRECTORY, SMOKE_DISPLAY_NAME_EMAIL, password);
  }

  const token = yield* askSmokeSignIn(SMOKE_DISPLAY_NAME_EMAIL, password);
  yield* askSmokeAssert(
    token.displayName === SMOKE_DISPLAY_NAME_EMAIL,
    `the access token's displayName is [${token.displayName}], expected the email [${SMOKE_DISPLAY_NAME_EMAIL}] (username [${token.username}])`,
  );

  const capitalsToken = yield* askSmokeSignIn(SMOKE_DISPLAY_NAME_EMAIL.toUpperCase(), password);
  yield* askSmokeAssert(
    capitalsToken.userId === token.userId,
    `signing in with the email in capitals reached user [${capitalsToken.userId}], not [${token.userId}]`,
  );
}
