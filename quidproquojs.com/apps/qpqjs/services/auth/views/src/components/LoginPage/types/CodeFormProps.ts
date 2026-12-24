import { Nullable } from '@qpqjs/core';

import { LoginApi } from '../../../modules/login/types/LoginApi';
import { LoginChallenge } from '../../../modules/login/types/LoginChallenge';

/** Props for `CodeForm`. */
export type CodeFormProps = {
  challenge: LoginChallenge;
  error: Nullable<string>;
  isBusy: boolean;
  onCode: LoginApi['loginEnterCode'];
  onCancel: LoginApi['loginSignOut'];
};
