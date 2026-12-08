import { describe, expect, it } from 'vitest';

import { Change } from './Change';
import { ChangeImpact } from './ChangeImpact';
import { ChangesFile } from './ChangesFile';
import { releaseNextChanges } from './releaseNextChanges';

const change = (id: string, impact: ChangeImpact = ChangeImpact.None): Change => ({
  id,
  title: id,
  impact,
  packages: ['@qpqjs/core'],
  description: 'It changed.',
});

const released: ChangesFile = { releases: [{ version: '0.12.0', date: '2026-11-30', changes: [change('old-one')] }] };

describe('releaseNextChanges', () => {
  it('files the unreleased changes under the new version, above the older releases', () => {
    const result = releaseNextChanges(released, [change('new-one')], '0.13.0', '2026-12-09');

    expect(result.releases.map((release) => release.version)).toEqual(['0.13.0', '0.12.0']);
    expect(result.releases[0]).toEqual({ version: '0.13.0', date: '2026-12-09', changes: [change('new-one')] });
    expect(result.releases[1]).toEqual(released.releases[0]);
  });

  it('lists data changes first, then api, then the rest, each by id', () => {
    const next = [
      change('b-feature'),
      change('z-api', ChangeImpact.Api),
      change('a-feature'),
      change('m-data', ChangeImpact.Data),
      change('a-api', ChangeImpact.Api),
    ];

    expect(releaseNextChanges(released, next, '0.13.0', '2026-12-09').releases[0]?.changes.map((item) => item.id)).toEqual([
      'm-data',
      'a-api',
      'z-api',
      'a-feature',
      'b-feature',
    ]);
  });

  it('makes a release with no changes when nothing is unreleased', () => {
    expect(releaseNextChanges(released, [], '0.12.1', '2026-12-09').releases[0]).toEqual({ version: '0.12.1', date: '2026-12-09', changes: [] });
  });

  it('starts the list when nothing has been released', () => {
    expect(releaseNextChanges({ releases: [] }, [change('first')], '1.0.0', '2027-01-01').releases).toEqual([
      { version: '1.0.0', date: '2027-01-01', changes: [change('first')] },
    ]);
  });

  it('adds to the newest release when run again for the same version, keeping its date', () => {
    const once = releaseNextChanges(released, [change('new-one')], '0.13.0', '2026-12-09');
    const twice = releaseNextChanges(once, [change('late-one', ChangeImpact.Api)], '0.13.0', '2026-12-10');

    expect(twice.releases.map((release) => release.version)).toEqual(['0.13.0', '0.12.0']);
    expect(twice.releases[0]).toEqual({ version: '0.13.0', date: '2026-12-09', changes: [change('late-one', ChangeImpact.Api), change('new-one')] });
  });

  it('refuses a version older than the newest release', () => {
    expect(() => releaseNextChanges(released, [change('new-one')], '0.11.5', '2026-12-09')).toThrow('0.11.5 is older than 0.12.0');
  });

  it('does not change its input', () => {
    releaseNextChanges(released, [change('new-one')], '0.13.0', '2026-12-09');

    expect(released.releases).toHaveLength(1);
  });
});
