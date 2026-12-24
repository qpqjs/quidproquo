import { LoginView } from '../types/LoginView';

/** Which login page an address is for. */
export const getLoginView = (pathname: string): LoginView => {
  switch (pathname.replace(/\/$/, '')) {
    case '/login/forgot':
      return LoginView.ForgotPassword;

    case '/login/reset':
      return LoginView.ResetPassword;

    case '/login/callback':
      return LoginView.IdentityProviderReturn;

    default:
      return LoginView.SignIn;
  }
};
