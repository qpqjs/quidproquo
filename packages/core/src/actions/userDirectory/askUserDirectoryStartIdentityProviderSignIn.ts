import { createActionRequester } from '../../logic/actions';
import { IdentityProviderSignIn, UserDirectoryIdentityProvider } from './types';
import { UserDirectoryActionType } from './UserDirectoryActionType';

/**
 * Starts a login with an identity provider, such as Google. Answers the address to send the browser to. The provider
 * sends it back to `redirectUri`, which has to be registered with the user directory's provider.
 */
export const askUserDirectoryStartIdentityProviderSignIn = createActionRequester<IdentityProviderSignIn>()({
  actionType: UserDirectoryActionType.StartIdentityProviderSignIn,
  getPayload: (userDirectoryName: string, identityProvider: UserDirectoryIdentityProvider, redirectUri: string) => ({
    userDirectoryName,
    identityProvider,
    redirectUri,
  }),
});
