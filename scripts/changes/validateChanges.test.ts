import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

import { Change } from './Change';
import { ChangeDeploy } from './ChangeDeploy';
import { ChangeImpact } from './ChangeImpact';
import { ChangesFile } from './ChangesFile';
import { ChangesInput } from './ChangesInput';
import { validateChanges } from './validateChanges';

const CHANGES_DIR = join(__dirname, '..', '..', 'changes');

const readSchema = (fileName: string): object => JSON.parse(readFileSync(join(CHANGES_DIR, fileName), 'utf8'));

const change = (overrides: Partial<Change> = {}): Change => ({
  id: 'queue-max-tries-default',
  title: 'Queues retry a failed message five times by default',
  impact: ChangeImpact.Api,
  packages: ['@qpqjs/core'],
  description: '`defineQueue` now defaults `maxTries` to 5. It was 1.',
  upgradePath: 'Make every queue handler safe to run more than once, or set `maxTries: 1`.',
  detect: '`defineQueue` called without `maxTries`.',
  verify: 'Every `defineQueue` call sets `maxTries` or has handlers that are safe to repeat. The type check does not catch this.',
  ...overrides,
});

const nextFile = (content: unknown, fileName?: string) => ({
  fileName: fileName ?? `${(content as Change).id}.json`,
  text: JSON.stringify(content),
});

const input = (changes: ChangesFile, next: { fileName: string; text: string }[] = []): ChangesInput => ({
  changesFile: { fileName: 'changes.json', text: JSON.stringify(changes) },
  nextFiles: next,
  changeSchema: readSchema('change.schema.json'),
  changesSchema: readSchema('changes.schema.json'),
  packageNames: ['@qpqjs/core', '@qpqjs/cli', 'quidproquo'],
});

describe('validateChanges', () => {
  it('finds nothing wrong with an empty record', () => {
    expect(validateChanges(input({ releases: [] }))).toEqual([]);
  });

  it('finds nothing wrong with releases newest first and an unreleased change of each impact', () => {
    const changes: ChangesFile = {
      releases: [
        { version: '0.12.0', date: '2026-11-30', changes: [change({ id: 'released-b' })] },
        { version: '0.11.0', date: '2026-11-25', changes: [change({ id: 'released-a', impact: ChangeImpact.Data })] },
        { version: '0.10.1', date: '2026-11-20', changes: [] },
      ],
    };
    const next = [
      nextFile(change()),
      nextFile(change({ id: 'new-feature', impact: ChangeImpact.None, upgradePath: undefined, detect: undefined, verify: undefined })),
      nextFile(
        change({
          id: 'keep-or-delete',
          impact: ChangeImpact.Data,
          deploy: ChangeDeploy.WithAnyLaterRelease,
          needsDecision: true,
          detect: 'defineStorageDrive',
          verify: 'every drive sets deleteOnRemove',
        }),
      ),
    ];

    expect(validateChanges(input(changes, next))).toEqual([]);
  });

  it('reports a file that is not JSON', () => {
    const problems = validateChanges(input({ releases: [] }, [{ fileName: 'broken.json', text: '{ "id": ' }]));

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('next/broken.json: not valid JSON');
  });

  it('reports a released file that is not JSON', () => {
    const problems = validateChanges({ ...input({ releases: [] }), changesFile: { fileName: 'changes.json', text: 'nope' } });

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('changes.json: not valid JSON');
  });

  it('requires an upgrade path when the impact is api or data, and not when it is none', () => {
    const withoutPath = (impact: ChangeImpact) => nextFile(change({ id: `impact-${impact}`, impact, upgradePath: undefined }));

    expect(validateChanges(input({ releases: [] }, [withoutPath(ChangeImpact.None)]))).toEqual([]);
    expect(validateChanges(input({ releases: [] }, [withoutPath(ChangeImpact.Api)]))).toEqual([
      "next/impact-api.json: must have required property 'upgradePath'",
    ]);
    expect(validateChanges(input({ releases: [] }, [withoutPath(ChangeImpact.Data)]))).toEqual([
      "next/impact-data.json: must have required property 'upgradePath'",
    ]);
  });

  it('requires an unreleased api or data change to say how to find the affected code and how to know it is done', () => {
    const bare = (impact: ChangeImpact) => nextFile(change({ id: `impact-${impact}`, impact, detect: undefined, verify: undefined }));

    expect(validateChanges(input({ releases: [] }, [bare(ChangeImpact.None)]))).toEqual([]);
    expect(validateChanges(input({ releases: [] }, [bare(ChangeImpact.Api)]))).toEqual([
      'next/impact-api.json: a change with the impact api must say how to find the code it affects (detect)',
      'next/impact-api.json: a change with the impact api must say how to know the upgrade is done (verify)',
    ]);
    expect(validateChanges(input({ releases: [] }, [bare(ChangeImpact.Data)]))).toEqual([
      'next/impact-data.json: a change with the impact data must say how to find the code it affects (detect)',
      'next/impact-data.json: a change with the impact data must say how to know the upgrade is done (verify)',
      'next/impact-data.json: a change with the impact data must say when the app has to be deployed (deploy)',
    ]);
  });

  it('lets a released api change go without them, since some were written before the rule', () => {
    const changes: ChangesFile = {
      releases: [{ version: '0.12.0', date: '2026-11-30', changes: [change({ detect: undefined, verify: undefined })] }],
    };

    expect(validateChanges(input(changes))).toEqual([]);
  });

  it('lets only a data change say when the app has to be deployed', () => {
    const problems = validateChanges(input({ releases: [] }, [nextFile(change({ deploy: ChangeDeploy.BeforeNextRelease }))]));

    expect(problems).toEqual([
      'next/queue-max-tries-default.json: queue-max-tries-default sets deploy, which only a change with the impact data may',
    ]);
  });

  it('lets a change require an earlier data change to be deployed first', () => {
    const changes: ChangesFile = {
      releases: [
        {
          version: '0.12.0',
          date: '2026-11-30',
          changes: [change({ id: 'stores-moved', impact: ChangeImpact.Data, deploy: ChangeDeploy.WithAnyLaterRelease })],
        },
      ],
    };
    const next = [nextFile(change({ id: 'old-store-removed', requiresDeployed: ['stores-moved'] }))];

    expect(validateChanges(input(changes, next))).toEqual([]);
  });

  it('reports a change that requires itself, a change that is not there, or one that is not a data change', () => {
    const changes: ChangesFile = { releases: [{ version: '0.12.0', date: '2026-11-30', changes: [change({ id: 'an-api-change' })] }] };
    const next = [nextFile(change({ id: 'old-store-removed', requiresDeployed: ['old-store-removed', 'never-written', 'an-api-change'] }))];

    expect(validateChanges(input(changes, next))).toEqual([
      'next/old-store-removed.json: old-store-removed cannot require itself to be deployed first',
      'next/old-store-removed.json: old-store-removed requires never-written to be deployed first, but there is no change with that id',
      'next/old-store-removed.json: old-store-removed requires an-api-change to be deployed first, but an-api-change is not a data change',
    ]);
  });

  it('reports a released change that requires one that is not released yet', () => {
    const changes: ChangesFile = {
      releases: [{ version: '0.12.0', date: '2026-11-30', changes: [change({ id: 'old-store-removed', requiresDeployed: ['stores-moved'] })] }],
    };
    const next = [nextFile(change({ id: 'stores-moved', impact: ChangeImpact.Data, deploy: ChangeDeploy.WithAnyLaterRelease }))];

    expect(validateChanges(input(changes, next))).toEqual([
      'changes.json 0.12.0: old-store-removed is released and requires stores-moved to be deployed first, but stores-moved is not released',
    ]);
  });

  it('reports an impact outside the three values, naming them', () => {
    const problems = validateChanges(input({ releases: [] }, [nextFile({ ...change(), impact: 'breaking' })]));

    expect(problems).toEqual(['next/queue-max-tries-default.json /impact: must be equal to one of the allowed values (none, api, data)']);
  });

  it('reports a field the schema does not know, naming it', () => {
    const problems = validateChanges(input({ releases: [] }, [nextFile({ ...change(), breaking: true })]));

    expect(problems).toEqual(['next/queue-max-tries-default.json: must NOT have additional properties ("breaking")']);
  });

  it('reports every missing field at once', () => {
    const problems = validateChanges(input({ releases: [] }, [nextFile({ id: 'half-written' })]));

    expect(problems).toEqual([
      "next/half-written.json: must have required property 'title'",
      "next/half-written.json: must have required property 'impact'",
      "next/half-written.json: must have required property 'packages'",
      "next/half-written.json: must have required property 'description'",
    ]);
  });

  it('reports an id that is not kebab-case', () => {
    const problems = validateChanges(input({ releases: [] }, [nextFile(change({ id: 'Queue_MaxTries' }), 'Queue_MaxTries.json')]));

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('next/Queue_MaxTries.json /id: must match pattern');
  });

  it('reports an unreleased file that is not named after its id', () => {
    const problems = validateChanges(input({ releases: [] }, [nextFile(change(), 'queues.json')]));

    expect(problems).toEqual(['next/queues.json: the file must be named after its id, queue-max-tries-default.json']);
  });

  it('reports an unreleased change that names a package the repo does not publish', () => {
    const problems = validateChanges(input({ releases: [] }, [nextFile(change({ packages: ['@qpqjs/core', '@qpqjs/gone'] }))]));

    expect(problems).toEqual(['next/queue-max-tries-default.json: @qpqjs/gone is not a package this repo publishes']);
  });

  it('lets a released change name a package that is no longer published', () => {
    const changes: ChangesFile = { releases: [{ version: '0.12.0', date: '2026-11-30', changes: [change({ packages: ['@qpqjs/gone'] })] }] };

    expect(validateChanges(input(changes))).toEqual([]);
  });

  it('reports a package name that could not be a published package', () => {
    const problems = validateChanges(input({ releases: [] }, [nextFile(change({ packages: ['core'] }))]));

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('next/queue-max-tries-default.json /packages/0: must match pattern');
  });

  it('reports anything in next that is not a json file', () => {
    const problems = validateChanges(input({ releases: [] }, [{ fileName: 'notes.md', text: '# notes' }]));

    expect(problems).toEqual(['next/notes.md: only .json files, one per change, belong in next/']);
  });

  it('reports an id used by two unreleased changes, or by an unreleased change and a released one', () => {
    const changes: ChangesFile = { releases: [{ version: '0.12.0', date: '2026-11-30', changes: [change({ id: 'released-a' })] }] };
    const problems = validateChanges(input(changes, [nextFile(change({ id: 'released-a' })), nextFile(change()), nextFile(change(), 'copy.json')]));

    expect(problems).toEqual([
      'next/copy.json: the file must be named after its id, queue-max-tries-default.json',
      'the id released-a is used 2 times (changes.json 0.12.0, next/released-a.json); an id is never reused',
      'the id queue-max-tries-default is used 2 times (next/queue-max-tries-default.json, next/copy.json); an id is never reused',
    ]);
  });

  it('reports an id used in two releases', () => {
    const changes: ChangesFile = {
      releases: [
        { version: '0.12.0', date: '2026-11-30', changes: [change()] },
        { version: '0.11.0', date: '2026-11-25', changes: [change()] },
      ],
    };

    expect(validateChanges(input(changes))).toEqual([
      'the id queue-max-tries-default is used 2 times (changes.json 0.12.0, changes.json 0.11.0); an id is never reused',
    ]);
  });

  it('reports releases that are not newest first, comparing the numbers and not the text', () => {
    const release = (version: string) => ({ version, date: '2026-11-30', changes: [] });

    expect(validateChanges(input({ releases: [release('0.10.0'), release('0.9.1'), release('0.9.0')] }))).toEqual([]);
    expect(validateChanges(input({ releases: [release('0.9.0'), release('0.10.0')] }))).toEqual([
      'changes.json: 0.10.0 comes after 0.9.0, but releases are listed newest first with no version twice',
    ]);
    expect(validateChanges(input({ releases: [release('1.0.0'), release('1.0.0')] }))).toEqual([
      'changes.json: 1.0.0 comes after 1.0.0, but releases are listed newest first with no version twice',
    ]);
  });

  it('reports a version that is not three plain numbers', () => {
    const problems = validateChanges(input({ releases: [{ version: 'v1.0', date: '2026-11-30', changes: [] }] }));

    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('changes.json /releases/0/version: must match pattern');
  });

  it('reports a release date that is not a real day', () => {
    const problems = validateChanges(input({ releases: [{ version: '1.0.0', date: '2026-02-30', changes: [] }] }));

    expect(problems).toEqual(['changes.json: 1.0.0 has the date 2026-02-30, which is not a real day']);
  });

  it('checks a released change against the same rules as an unreleased one', () => {
    const changes = { releases: [{ version: '1.0.0', date: '2026-11-30', changes: [{ ...change(), upgradePath: undefined }] }] } as ChangesFile;

    expect(validateChanges(input(changes))).toEqual(["changes.json /releases/0/changes/0: must have required property 'upgradePath'"]);
  });
});
