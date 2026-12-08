import { Change } from './Change';
import { ChangesFile } from './ChangesFile';
import { compareVersions } from './compareVersions';
import { sortChangesForRelease } from './sortChangesForRelease';

/**
 * The released list with the unreleased changes filed under `version`, at the top. Running it again
 * for a version that is already the newest adds the changes to that release, so a release that failed
 * part way can be rerun. Throws when `version` is older than the newest release.
 */
export const releaseNextChanges = (changesFile: ChangesFile, next: Change[], version: string, date: string): ChangesFile => {
  const [newest, ...older] = changesFile.releases;

  if (newest && compareVersions(version, newest.version) < 0) {
    throw new Error(`${version} is older than ${newest.version}, the newest release in changes.json`);
  }

  if (newest && newest.version === version) {
    return { releases: [{ ...newest, changes: sortChangesForRelease([...newest.changes, ...next]) }, ...older] };
  }

  return { releases: [{ version, date, changes: sortChangesForRelease(next) }, ...changesFile.releases] };
};
