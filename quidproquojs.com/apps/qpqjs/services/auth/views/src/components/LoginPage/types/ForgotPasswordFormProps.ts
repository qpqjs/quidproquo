import { LoginApi } from '../../../modules/login/types/LoginApi';

/** Props for `ForgotPasswordForm`. */
export type ForgotPasswordFormProps = {
  onForgotPassword: LoginApi['loginForgotPassword'];
};
