import { RefreshAuthTokensProvider, useQpqRuntime } from '@qpqjs/web-react';

import { loginRuntime } from '../../../modules/login/loginRuntime';
import { LoginStatus } from '../../../modules/login/types/LoginStatus';
import { LoginForm } from './LoginForm';
import { SignedInPanel } from './SignedInPanel';

/** WorkOS access tokens last five minutes, so the default of ten minutes early would refresh without stopping. */
const REFRESH_BUFFER_MINUTES = 1;

/** The sign in form, or who is signed in. */
export const LoginScreen = () => {
  const [api, state] = useQpqRuntime(loginRuntime);

  return (
    <RefreshAuthTokensProvider
      authenticationInfo={state.authenticationInfo ?? undefined}
      bufferMinutes={REFRESH_BUFFER_MINUTES}
      refreshTokens={api.loginRefresh}
    >
      <main className="login">
        <a className="login__home" href="/">
          quid<span>pro</span>quo
        </a>

        {state.status === LoginStatus.SignedIn && state.user ? (
          <SignedInPanel onSignOut={api.loginSignOut} user={state.user} />
        ) : (
          <LoginForm error={state.error} isBusy={state.status === LoginStatus.SigningIn} onSignIn={api.loginSignIn} />
        )}
      </main>
    </RefreshAuthTokensProvider>
  );
};
