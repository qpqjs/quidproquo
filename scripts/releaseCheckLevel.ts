// Refuses a release whose level is too small for the unreleased changes in changes/next:
// a patch while any of them is `api` or `data`, and from version 1 a minor while any is `data`.
// npm reads `^0.1.34` as "any 0.1.x" and `^1.2.0` as "any 1.x", so a break shipped below its
// level reaches every caller unasked.
// Usage: npx tsx ./scripts/releaseCheckLevel.ts <patch|minor|major>

import { readFileSync } from 'fs';
import { join } from 'path';

import { ChangeImpact } from './changes/ChangeImpact';
import { loadValidChanges } from './changes/loadValidChanges';
import { ReleaseLevel } from './changes/ReleaseLevel';
import { isReleaseLevelEnough, requiredReleaseLevel } from './changes/requiredReleaseLevel';

const ROOT = join(__dirname, '..');
const LEVELS: string[] = Object.values(ReleaseLevel);

const main = (): void => {
  const level = process.argv[2];

  if (!level || !LEVELS.includes(level)) {
    console.error(`Expected a release level (${LEVELS.join(', ')}), got: ${level ?? 'nothing'}`);
    process.exit(1);
  }

  const currentVersion: string = JSON.parse(readFileSync(join(ROOT, 'packages', 'core', 'package.json'), 'utf8')).version;
  const { next } = loadValidChanges(ROOT);
  const required = requiredReleaseLevel(next, currentVersion);

  if (!isReleaseLevelEnough(level as ReleaseLevel, required)) {
    console.error(`changes/next needs a ${required} release on top of ${currentVersion}, not a ${level}, because of:`);
    next.filter((change) => change.impact !== ChangeImpact.None).forEach((change) => console.error(`  ${change.impact}  next/${change.id}.json`));
    console.error('If one of them does not break someone upgrading from the last release, correct its impact and run again.');
    process.exit(1);
  }

  console.log(`${level} release on top of ${currentVersion}: ${next.length} unreleased change(s), which need at least a ${required}`);
};

main();
