import { LoginApi } from '../../../modules/login/types/LoginApi';
import { LoginState } from '../../../modules/login/types/LoginState';
import { LoginView } from './LoginView';

/** Props for `LoginPanel`. */
export type LoginPanelProps = {
  api: LoginApi;
  state: LoginState;
  view: LoginView;
};
