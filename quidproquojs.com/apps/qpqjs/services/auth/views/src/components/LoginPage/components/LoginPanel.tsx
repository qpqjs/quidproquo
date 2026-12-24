import { UserDirectoryIdentityProvider } from '@qpqjs/core';

import { LoginStatus } from '../../../modules/login/types/LoginStatus';
import { LoginPanelProps } from '../types/LoginPanelProps';
import { LoginView } from '../types/LoginView';
import { getIdentityProviderRedirectUri } from '../utils/getIdentityProviderRedirectUri';
import { keepStartedIdentityProviderSignIn } from '../utils/startedIdentityProviderSignIn';
import { CodeForm } from './CodeForm';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { LoginForm } from './LoginForm';
import { ResetPasswordForm } from './ResetPasswordForm';
import { SignedInPanel } from './SignedInPanel';

/** The one thing to show: who is signed in, the code that is still needed, or the form this address is for. */
export const LoginPanel = ({ api, state, view }: LoginPanelProps) => {
  const isBusy = state.status === LoginStatus.SigningIn;

  const onIdentityProvider = async (identityProvider: UserDirectoryIdentityProvider) => {
    const started = await api.loginStartIdentityProvider(identityProvider, getIdentityProviderRedirectUri());

    if (started) {
      keepStartedIdentityProviderSignIn(started);
      window.location.assign(started.url);
    }
  };

  if (state.status === LoginStatus.SignedIn && state.user) {
    return (
      <SignedInPanel onChangePassword={api.loginChangePassword} onSignOut={api.loginSignOut} usedPassword={state.usedPassword} user={state.user} />
    );
  }

  if (state.challenge) {
    return <CodeForm challenge={state.challenge} error={state.error} isBusy={isBusy} onCancel={api.loginSignOut} onCode={api.loginEnterCode} />;
  }

  if (view === LoginView.ForgotPassword) {
    return <ForgotPasswordForm onForgotPassword={api.loginForgotPassword} />;
  }

  if (view === LoginView.ResetPassword) {
    return <ResetPasswordForm error={state.error} isBusy={isBusy} onResetPassword={api.loginResetPassword} />;
  }

  return <LoginForm error={state.error} isBusy={isBusy} onIdentityProvider={onIdentityProvider} onSignIn={api.loginSignIn} />;
};
