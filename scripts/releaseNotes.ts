// Writes one version's release notes to a file, for the GitHub release body, from that
// version's entry in changes/changes.json. Fails when the version has no entry, which also
// catches a release that skipped releaseChanges.ts.
// Usage: npx tsx ./scripts/releaseNotes.ts <version> <outFile>

import { mkdirSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';

import { buildReleaseNotes } from './changes/buildReleaseNotes';
import { loadValidChanges } from './changes/loadValidChanges';

const ROOT = join(__dirname, '..');

const main = (): void => {
  const [version, outFile] = process.argv.slice(2);

  if (!version || !outFile) {
    console.error('Usage: releaseNotes.ts <version> <outFile>');
    process.exit(1);
  }

  const release = loadValidChanges(ROOT).changesFile.releases.find((candidate) => candidate.version === version);

  if (!release) {
    console.error(`changes/changes.json has no entry for ${version}`);
    process.exit(1);
  }

  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, `${buildReleaseNotes(release)}\n`, 'utf8');
  console.log(`wrote the ${version} release notes to ${outFile}`);
};

main();
