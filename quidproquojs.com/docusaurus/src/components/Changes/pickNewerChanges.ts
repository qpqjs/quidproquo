import { ChangesFile } from './ChangesFile';

const toParts = (version: string): number[] => version.split('.').map(Number);

const compareVersions = (a: string, b: string): number => {
  const [aMajor = 0, aMinor = 0, aPatch = 0] = toParts(a);
  const [bMajor = 0, bMinor = 0, bPatch = 0] = toParts(b);

  return aMajor - bMajor || aMinor - bMinor || aPatch - bPatch;
};

const isChangesFile = (value: unknown): value is ChangesFile =>
  typeof value === 'object' &&
  value !== null &&
  Array.isArray((value as ChangesFile).releases) &&
  (value as ChangesFile).releases.every((release) => typeof release?.version === 'string' && Array.isArray(release?.changes));

/**
 * The list to show: the fetched one when it is a changes file whose newest release is the same as or
 * newer than the one this site was built with, otherwise the built-in one. A site built from a branch
 * ahead of main therefore keeps showing its own, newer list.
 */
export const pickNewerChanges = (builtIn: ChangesFile, fetched: unknown): ChangesFile => {
  if (!isChangesFile(fetched)) {
    return builtIn;
  }

  const [fetchedNewest] = fetched.releases;
  const [builtInNewest] = builtIn.releases;

  if (!fetchedNewest) {
    return builtIn;
  }

  return !builtInNewest || compareVersions(fetchedNewest.version, builtInNewest.version) >= 0 ? fetched : builtIn;
};
