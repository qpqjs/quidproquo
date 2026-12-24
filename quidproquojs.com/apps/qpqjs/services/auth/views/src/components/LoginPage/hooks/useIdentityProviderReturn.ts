import { useEffect } from 'react';

import { LoginApi } from '../../../modules/login/types/LoginApi';
import { LoginView } from '../types/LoginView';
import { getIdentityProviderRedirectUri } from '../utils/getIdentityProviderRedirectUri';
import { takeStartedIdentityProviderSignIn } from '../utils/startedIdentityProviderSignIn';

/** Finishes signing in when the browser comes back from an identity provider. */
export const useIdentityProviderReturn = (view: LoginView, completeIdentityProvider: LoginApi['loginCompleteIdentityProvider']): void => {
  useEffect(() => {
    if (view !== LoginView.IdentityProviderReturn) {
      return;
    }

    // Waits a tick, because strict mode mounts twice in development: the first mount's state is thrown away, and the code
    // only works once, so it must not be spent there.
    const timer = setTimeout(() => {
      const query = new URLSearchParams(window.location.search);
      // The code should not stay in the address bar or the history.
      window.history.replaceState(null, '', '/login');

      completeIdentityProvider({
        code: query.get('code'),
        state: query.get('state'),
        started: takeStartedIdentityProviderSignIn(),
        redirectUri: getIdentityProviderRedirectUri(),
      });
    });

    return () => clearTimeout(timer);
  }, [view, completeIdentityProvider]);
};
