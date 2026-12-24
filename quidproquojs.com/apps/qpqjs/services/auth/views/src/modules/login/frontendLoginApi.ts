import { askLoginChangePassword } from './logic/askLoginChangePassword';
import { askLoginCompleteIdentityProvider } from './logic/askLoginCompleteIdentityProvider';
import { askLoginEnterCode } from './logic/askLoginEnterCode';
import { askLoginForgotPassword } from './logic/askLoginForgotPassword';
import { askLoginRefresh } from './logic/askLoginRefresh';
import { askLoginResetPassword } from './logic/askLoginResetPassword';
import { askLoginSignIn } from './logic/askLoginSignIn';
import { askLoginSignOut } from './logic/askLoginSignOut';
import { askLoginStartIdentityProvider } from './logic/askLoginStartIdentityProvider';

/** What the login page can do. */
export const frontendLoginApi = {
  askLoginChangePassword,
  askLoginCompleteIdentityProvider,
  askLoginEnterCode,
  askLoginForgotPassword,
  askLoginRefresh,
  askLoginResetPassword,
  askLoginSignIn,
  askLoginSignOut,
  askLoginStartIdentityProvider,
};
