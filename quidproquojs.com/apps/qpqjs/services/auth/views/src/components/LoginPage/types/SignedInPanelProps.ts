import { SignedInUser } from '@qpqjs/auth-models';

import { LoginApi } from '../../../modules/login/types/LoginApi';

/** Props for `SignedInPanel`. */
export type SignedInPanelProps = {
  user: SignedInUser;
  usedPassword: boolean;
  onChangePassword: LoginApi['loginChangePassword'];
  onSignOut: LoginApi['loginSignOut'];
};
