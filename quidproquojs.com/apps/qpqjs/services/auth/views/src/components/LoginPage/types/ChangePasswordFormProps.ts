import { LoginApi } from '../../../modules/login/types/LoginApi';

/** Props for `ChangePasswordForm`. */
export type ChangePasswordFormProps = {
  onChangePassword: LoginApi['loginChangePassword'];
};
