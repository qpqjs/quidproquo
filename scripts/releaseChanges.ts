// Files the unreleased changes under the version being released: every file in changes/next moves
// into changes/changes.json under the version the packages now carry, and changes/next is emptied.
// Runs right after the version bump, before the bump commit, which picks the result up.
// Usage: npx tsx ./scripts/releaseChanges.ts

import { readFileSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { format, resolveConfig } from 'prettier';

import { loadValidChanges } from './changes/loadValidChanges';
import { releaseNextChanges } from './changes/releaseNextChanges';

const ROOT = join(__dirname, '..');
const CHANGES_FILE = join(ROOT, 'changes', 'changes.json');

const main = async (): Promise<void> => {
  const version: string = JSON.parse(readFileSync(join(ROOT, 'packages', 'core', 'package.json'), 'utf8')).version;
  const date = new Date().toISOString().slice(0, 10);

  const { changesFile, next } = loadValidChanges(ROOT);
  const released = releaseNextChanges(changesFile, next, version, date);

  // Formatted the way the repo's formatter leaves a json file, so the release adds no formatting noise.
  const text = await format(JSON.stringify(released), { ...(await resolveConfig(CHANGES_FILE)), filepath: CHANGES_FILE });

  writeFileSync(CHANGES_FILE, text, 'utf8');
  rmSync(join(ROOT, 'changes', 'next'), { recursive: true, force: true });

  console.log(`filed ${next.length} change(s) under ${version} in changes/changes.json`);
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
