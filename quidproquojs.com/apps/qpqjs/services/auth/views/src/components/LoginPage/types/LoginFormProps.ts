import { Nullable, UserDirectoryIdentityProvider } from '@qpqjs/core';

import { LoginApi } from '../../../modules/login/types/LoginApi';

/** Props for `LoginForm`. */
export type LoginFormProps = {
  error: Nullable<string>;
  isBusy: boolean;
  onSignIn: LoginApi['loginSignIn'];
  onIdentityProvider: (identityProvider: UserDirectoryIdentityProvider) => void;
};
