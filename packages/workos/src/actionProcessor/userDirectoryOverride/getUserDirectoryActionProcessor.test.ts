import { UserDirectoryActionType } from '@qpqjs/core';
import { buildTestQpqConfig } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { getUserDirectoryActionProcessor } from './getUserDirectoryActionProcessor';

describe('getUserDirectoryActionProcessor', () => {
  // An action missing here would go to the provider underneath, which does not know this directory's users.
  it('overrides every user directory action except the one that only writes to the session', async () => {
    const processors = await getUserDirectoryActionProcessor(buildTestQpqConfig(), async () => null);

    expect(Object.keys(processors).sort()).toEqual(
      Object.values(UserDirectoryActionType)
        .filter((actionType) => actionType !== UserDirectoryActionType.SetDecodedAccessToken)
        .sort(),
    );
  });
});
