import { Nullable } from '@qpqjs/core';

import { LoginApi } from '../../../modules/login/types/LoginApi';

/** Props for `ResetPasswordForm`. */
export type ResetPasswordFormProps = {
  error: Nullable<string>;
  isBusy: boolean;
  onResetPassword: LoginApi['loginResetPassword'];
};
