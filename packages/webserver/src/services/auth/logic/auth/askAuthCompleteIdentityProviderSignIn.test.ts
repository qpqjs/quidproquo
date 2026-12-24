import { Action, ConfigActionType, UserDirectoryActionType } from '@qpqjs/core';
import { runStory } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { askAuthCompleteIdentityProviderSignIn } from './askAuthCompleteIdentityProviderSignIn';

describe('askAuthCompleteIdentityProviderSignIn', () => {
  it('finishes the login against the resolved directory', () => {
    let captured: Action<any> | undefined;

    runStory(askAuthCompleteIdentityProviderSignIn('code', 'verifier', 'https://site.test/back'), {
      [ConfigActionType.GetGlobal]: 'my-directory',
      [UserDirectoryActionType.CompleteIdentityProviderSignIn]: (action: Action<any>) => {
        captured = action;
        return {};
      },
    });

    expect(captured?.payload).toEqual({
      userDirectoryName: 'my-directory',
      code: 'code',
      codeVerifier: 'verifier',
      redirectUri: 'https://site.test/back',
    });
  });
});
