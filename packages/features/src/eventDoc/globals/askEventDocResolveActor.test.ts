import { ConfigActionType, UserDirectoryActionType } from '@qpqjs/core';
import { runStory } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { askEventDocResolveActor } from './askEventDocResolveActor';

// A directory that signs in by email or phone gives every user a generated username, so naming
// the actor by the username would record an id as who made a change.

describe('askEventDocResolveActor', () => {
  it('names the actor by the token display name, not the username', () => {
    const actor = runStory(askEventDocResolveActor(), {
      [ConfigActionType.GetGlobal]: 'app-users',
      [UserDirectoryActionType.ReadAccessToken]: { userId: 'sub-1', username: 'sub-1', displayName: 'joe@example.com' },
    });

    expect(actor).toEqual({ userId: 'sub-1', userDisplayName: 'joe@example.com' });
  });

  it('throws Unauthorized when there is no user', () => {
    const runAnonymous = () =>
      runStory(askEventDocResolveActor(), {
        [ConfigActionType.GetGlobal]: 'app-users',
        [UserDirectoryActionType.ReadAccessToken]: {},
      });

    expect(runAnonymous).toThrowError(/not authenticated/);
  });
});
