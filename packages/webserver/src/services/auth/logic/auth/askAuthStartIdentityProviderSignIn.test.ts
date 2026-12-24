import { Action, ConfigActionType, ErrorTypeEnum, UserDirectoryActionType, UserDirectoryIdentityProvider } from '@qpqjs/core';
import { runStory } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { AUTH_IDENTITY_PROVIDERS_GLOBAL_KEY } from '../../config';
import { askAuthStartIdentityProviderSignIn } from './askAuthStartIdentityProviderSignIn';

const globals = (action: Action<any>) =>
  action.payload.globalName === AUTH_IDENTITY_PROVIDERS_GLOBAL_KEY ? [UserDirectoryIdentityProvider.Google] : 'my-directory';

describe('askAuthStartIdentityProviderSignIn', () => {
  it('starts a login with an allowed provider', () => {
    let captured: Action<any> | undefined;

    runStory(askAuthStartIdentityProviderSignIn('Google', 'https://site.test/back'), {
      [ConfigActionType.GetGlobal]: globals,
      [UserDirectoryActionType.StartIdentityProviderSignIn]: (action: Action<any>) => {
        captured = action;
        return { url: 'u', state: 's', codeVerifier: 'v' };
      },
    });

    expect(captured?.payload).toEqual({ userDirectoryName: 'my-directory', identityProvider: 'Google', redirectUri: 'https://site.test/back' });
  });

  it('refuses a provider the auth system does not list', () => {
    expect(() => runStory(askAuthStartIdentityProviderSignIn('Other', 'https://site.test/back'), { [ConfigActionType.GetGlobal]: globals })).toThrow(
      expect.objectContaining({ errorType: ErrorTypeEnum.BadRequest }),
    );
  });
});
