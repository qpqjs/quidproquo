import { captureRequester } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { askUserDirectoryStartIdentityProviderSignIn } from './askUserDirectoryStartIdentityProviderSignIn';
import { UserDirectoryIdentityProvider } from './types';
import { UserDirectoryActionType } from './UserDirectoryActionType';

describe('askUserDirectoryStartIdentityProviderSignIn', () => {
  it('yields a StartIdentityProviderSignIn action carrying everything it was given', () => {
    const { action } = captureRequester(
      askUserDirectoryStartIdentityProviderSignIn('pool', UserDirectoryIdentityProvider.Google, 'https://site.test/back'),
    );

    expect(action).toEqual({
      type: UserDirectoryActionType.StartIdentityProviderSignIn,
      payload: { userDirectoryName: 'pool', identityProvider: 'Google', redirectUri: 'https://site.test/back' },
    });
  });
});
