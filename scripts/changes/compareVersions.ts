const toParts = (version: string): number[] => version.split('.').map(Number);

/** Orders two `major.minor.patch` versions: negative when `a` is the older, positive when it is the newer, zero when they are the same. */
export const compareVersions = (a: string, b: string): number => {
  const [aMajor = 0, aMinor = 0, aPatch = 0] = toParts(a);
  const [bMajor = 0, bMinor = 0, bPatch = 0] = toParts(b);

  return aMajor - bMajor || aMinor - bMinor || aPatch - bPatch;
};
