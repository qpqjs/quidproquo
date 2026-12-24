import { captureRequester } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { askUserDirectoryCompleteIdentityProviderSignIn } from './askUserDirectoryCompleteIdentityProviderSignIn';
import { UserDirectoryActionType } from './UserDirectoryActionType';

describe('askUserDirectoryCompleteIdentityProviderSignIn', () => {
  it('yields a CompleteIdentityProviderSignIn action carrying everything it was given', () => {
    const { action } = captureRequester(askUserDirectoryCompleteIdentityProviderSignIn('pool', 'code', 'verifier', 'https://site.test/back'));

    expect(action).toEqual({
      type: UserDirectoryActionType.CompleteIdentityProviderSignIn,
      payload: { userDirectoryName: 'pool', code: 'code', codeVerifier: 'verifier', redirectUri: 'https://site.test/back' },
    });
  });
});
