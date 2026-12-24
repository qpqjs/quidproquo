import {
  askConfigGetGlobal,
  AskResponse,
  askThrowError,
  askUserDirectoryStartIdentityProviderSignIn,
  ErrorTypeEnum,
  IdentityProviderSignIn,
  UserDirectoryIdentityProvider,
} from '@qpqjs/core';

import { AUTH_IDENTITY_PROVIDERS_GLOBAL_KEY } from '../../config';
import { askAuthGetUserDirectoryName } from './askAuthGetUserDirectoryName';

/** Starts a login with one of the identity providers the auth system allows. */
export function* askAuthStartIdentityProviderSignIn(identityProvider: string, redirectUri: string): AskResponse<IdentityProviderSignIn> {
  const allowedProviders = yield* askConfigGetGlobal<UserDirectoryIdentityProvider[]>(AUTH_IDENTITY_PROVIDERS_GLOBAL_KEY);
  const allowedProvider = allowedProviders.find((provider) => provider === identityProvider);

  if (!allowedProvider) {
    return yield* askThrowError(ErrorTypeEnum.BadRequest, 'Logging in with that identity provider is not available');
  }

  const userDirectoryName = yield* askAuthGetUserDirectoryName();

  return yield* askUserDirectoryStartIdentityProviderSignIn(userDirectoryName, allowedProvider, redirectUri);
}
