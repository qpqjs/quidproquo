import { describe, expect, it } from 'vitest';

import { ChangeDeploy } from './ChangeDeploy';
import { ChangeImpact } from './ChangeImpact';
import { buildReleaseNotes } from './buildReleaseNotes';

const LINK = 'Every release and how to upgrade to it: [changes.json](https://github.com/qpqjs/quidproquo/blob/main/changes/changes.json).';

describe('buildReleaseNotes', () => {
  it('lists the breaking changes with how to upgrade, then everything else', () => {
    const notes = buildReleaseNotes({
      version: '1.0.0',
      date: '2027-01-01',
      changes: [
        {
          id: 'stores-moved',
          title: 'Stores moved',
          impact: ChangeImpact.Data,
          packages: ['@qpqjs/core'],
          description: 'Rows live in a new store.',
          upgradePath: 'Rebuild the rows.',
        },
        {
          id: 'queue-tries',
          title: 'Queues try five times',
          impact: ChangeImpact.Api,
          packages: ['@qpqjs/core'],
          description: '`maxTries` defaults to 5.',
          upgradePath: 'Pass `maxTries: 1`.',
        },
        { id: 'new-thing', title: 'A new thing', impact: ChangeImpact.None, packages: ['@qpqjs/core'], description: 'There is a new thing.' },
        {
          id: 'cache',
          title: 'A longer prompt',
          impact: ChangeImpact.None,
          packages: ['@qpqjs/features'],
          description: 'The prompt is longer.\n\nIt has two parts.',
          upgradePath: 'Nothing to change.',
        },
      ],
    });

    expect(notes).toBe(
      [
        '## Breaking changes',
        '### Stores moved',
        'Rows live in a new store.',
        '**To upgrade:** Rebuild the rows.',
        '**Deploy this version to every environment before upgrading any further.**',
        '### Queues try five times',
        '`maxTries` defaults to 5.',
        '**To upgrade:** Pass `maxTries: 1`.',
        '## Changes',
        '- **A new thing.** There is a new thing.\n- **A longer prompt.** The prompt is longer.\n  \n  It has two parts.\n  \n  Nothing to change.',
        LINK,
      ].join('\n\n'),
    );
  });

  it('leaves out the heading of a part with nothing in it', () => {
    const notes = buildReleaseNotes({
      version: '0.12.1',
      date: '2026-12-09',
      changes: [
        { id: 'new-thing', title: 'A new thing', impact: ChangeImpact.None, packages: ['@qpqjs/core'], description: 'There is a new thing.' },
      ],
    });

    expect(notes).toBe(['## Changes', '- **A new thing.** There is a new thing.', LINK].join('\n\n'));
  });

  it('says so when a release changes nothing for an app', () => {
    expect(buildReleaseNotes({ version: '0.12.1', date: '2026-12-09', changes: [] })).toBe(
      ['Nothing in this release changes what the packages do for an app.', LINK].join('\n\n'),
    );
  });

  it('says when a data change can be deployed with a later version, and what must be deployed first', () => {
    const notes = buildReleaseNotes({
      version: '1.0.0',
      date: '2027-01-01',
      changes: [
        {
          id: 'old-store-removed',
          title: 'The old store is removed',
          impact: ChangeImpact.Data,
          packages: ['@qpqjs/core'],
          description: 'The old store is no longer declared.',
          upgradePath: 'Finish the rebuild first.',
          deploy: ChangeDeploy.WithAnyLaterRelease,
          requiresDeployed: ['stores-moved'],
        },
      ],
    });

    expect(notes).toBe(
      [
        '## Breaking changes',
        '### The old store is removed',
        'The old store is no longer declared.',
        '**To upgrade:** Finish the rebuild first.',
        '**Before installing this version, deploy and finish:** `stores-moved`.',
        '**This needs a deploy. It can go out with this version or any later one.**',
        LINK,
      ].join('\n\n'),
    );
  });
});
