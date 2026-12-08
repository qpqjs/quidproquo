import { describe, expect, it } from 'vitest';

import { Change } from './Change';
import { ChangeDeploy } from './ChangeDeploy';
import { ChangeImpact } from './ChangeImpact';
import { mustDeployBeforeNextRelease } from './mustDeployBeforeNextRelease';

const change = (overrides: Partial<Change>): Change => ({
  id: 'stores-moved',
  title: 'Stores moved',
  impact: ChangeImpact.Data,
  packages: ['@qpqjs/core'],
  description: 'Rows live in a new store.',
  upgradePath: 'Rebuild the rows.',
  ...overrides,
});

describe('mustDeployBeforeNextRelease', () => {
  it('is true for a data change that says so, and for one that says nothing', () => {
    expect(mustDeployBeforeNextRelease(change({ deploy: ChangeDeploy.BeforeNextRelease }))).toBe(true);
    expect(mustDeployBeforeNextRelease(change({}))).toBe(true);
  });

  it('is false for a data change that can go out with a later release', () => {
    expect(mustDeployBeforeNextRelease(change({ deploy: ChangeDeploy.WithAnyLaterRelease }))).toBe(false);
  });

  it('is false for a change that does not touch data', () => {
    expect(mustDeployBeforeNextRelease(change({ impact: ChangeImpact.Api }))).toBe(false);
    expect(mustDeployBeforeNextRelease(change({ impact: ChangeImpact.None }))).toBe(false);
  });
});
