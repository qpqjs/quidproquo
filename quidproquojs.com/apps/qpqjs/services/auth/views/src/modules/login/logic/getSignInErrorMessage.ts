import { askUserDirectoryAuthenticateUserBase, ErrorTypeEnum } from '@qpqjs/core';

/** What to tell someone whose sign in was refused, from the error type the server sent. */
export const getSignInErrorMessage = (errorType?: string): string => {
  switch (errorType) {
    case askUserDirectoryAuthenticateUserBase.errorType.UserNotFound:
    case askUserDirectoryAuthenticateUserBase.errorType.InvalidPassword:
      return 'That email and password did not match an account.';

    case ErrorTypeEnum.NotImplemented:
      return 'This account needs another step to sign in, and this site cannot do that yet.';

    default:
      return 'Signing in is not working right now. Try again in a minute.';
  }
};
