import { RefreshAuthTokensProvider, useQpqRuntime } from '@qpqjs/web-react';

import { useState } from 'react';

import { loginRuntime } from '../../../modules/login/loginRuntime';
import { useIdentityProviderReturn } from '../hooks/useIdentityProviderReturn';
import { getLoginView } from '../utils/getLoginView';
import { LoginPanel } from './LoginPanel';

/** WorkOS access tokens last five minutes, so the default of ten minutes early would refresh without stopping. */
const REFRESH_BUFFER_MINUTES = 1;

/** Everything under `/login`, and what keeps the visitor signed in. */
export const LoginScreen = () => {
  const [api, state] = useQpqRuntime(loginRuntime);
  const [view] = useState(() => getLoginView(window.location.pathname));

  useIdentityProviderReturn(view, api.loginCompleteIdentityProvider);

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

        <LoginPanel api={api} state={state} view={view} />
      </main>
    </RefreshAuthTokensProvider>
  );
};
