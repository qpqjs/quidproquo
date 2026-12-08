// Checks the changes record under `changes/`: the released list (changes.json) and every unreleased
// change (next/*.json) against their schemas, plus the rules a schema cannot hold (ids never reused,
// versions in order, a next file named after its id). Exits 1 and lists every problem when there is one.
// Usage: npx tsx ./scripts/checkChanges.ts

import { join } from 'path';

import { loadChangesInput } from './changes/loadChangesInput';
import { validateChanges } from './changes/validateChanges';

const ROOT = join(__dirname, '..');

const main = (): void => {
  const input = loadChangesInput(ROOT);
  const problems = validateChanges(input);

  if (problems.length > 0) {
    console.error(`changes/ has ${problems.length} problem(s):`);
    problems.forEach((problem) => console.error(`  ${problem}`));
    process.exit(1);
  }

  const released = JSON.parse(input.changesFile.text).releases.length;
  console.log(`changes/ is valid: ${released} released version(s), ${input.nextFiles.length} unreleased change(s)`);
};

main();
