import { askUserDirectoryChangePassword, askUserDirectoryConfirmForgotPassword } from '@qpqjs/core';

/** What to tell someone whose new password was refused, from the error type the server sent. */
export const getNewPasswordErrorMessage = (errorType?: string): string => {
  switch (errorType) {
    case askUserDirectoryConfirmForgotPassword.errorType.InvalidNewPassword:
    case askUserDirectoryChangePassword.errorType.InvalidNewPassword:
      return 'That password is too easy to guess. Try a longer one.';

    case askUserDirectoryConfirmForgotPassword.errorType.InvalidCode:
    case askUserDirectoryConfirmForgotPassword.errorType.ExpiredCode:
      return 'That reset link has expired or was already used. Ask for a new one.';

    case askUserDirectoryChangePassword.errorType.IncorrectPassword:
      return 'Your current password was not right.';

    case askUserDirectoryConfirmForgotPassword.errorType.LimitExceeded:
    case askUserDirectoryChangePassword.errorType.LimitExceeded:
      return 'Too many tries. Wait a minute, then try again.';

    default:
      return 'That is not working right now. Try again in a minute.';
  }
};
