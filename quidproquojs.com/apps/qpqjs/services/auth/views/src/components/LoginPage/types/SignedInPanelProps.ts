import { SignedInUser } from '@qpqjs/auth-models';

import { LoginApi } from '../../../modules/login/types/LoginApi';

/** Props for `SignedInPanel`. */
export type SignedInPanelProps = {
  user: SignedInUser;
  onSignOut: LoginApi['loginSignOut'];
};
