import { createActionRequester } from '../../logic/actions';
import { AuthenticateUserResponse } from './types';
import { UserDirectoryActionType } from './UserDirectoryActionType';

/**
 * Finishes a login started with `askUserDirectoryStartIdentityProviderSignIn`, with the `code` the browser came back
 * with. The caller must first check that the `state` it came back with is the one that login started with.
 */
export const askUserDirectoryCompleteIdentityProviderSignIn = createActionRequester<AuthenticateUserResponse>()({
  actionType: UserDirectoryActionType.CompleteIdentityProviderSignIn,
  errorTypes: [
    'Unauthorized', // the code is wrong, used or expired, or this person may not log in; they have to start again
    'LimitExceeded', // too many attempts; the caller should back off and retry later
  ],
  getPayload: (userDirectoryName: string, code: string, codeVerifier: string, redirectUri: string) => ({
    userDirectoryName,
    code,
    codeVerifier,
    redirectUri,
  }),
});
