import { Change } from './Change';
import { ChangeImpact } from './ChangeImpact';
import { ReleaseLevel } from './ReleaseLevel';

const LEVELS_LOWEST_FIRST = [ReleaseLevel.Patch, ReleaseLevel.Minor, ReleaseLevel.Major];

const majorOf = (version: string): number => Number(version.split('.')[0]);

/** True when a release at `level` is big enough for a set of changes that needs `required`. */
export const isReleaseLevelEnough = (level: ReleaseLevel, required: ReleaseLevel): boolean =>
  LEVELS_LOWEST_FIRST.indexOf(level) >= LEVELS_LOWEST_FIRST.indexOf(required);

/**
 * The smallest bump that may carry these changes on top of `currentVersion`: a patch when nothing
 * breaks, a minor when any change is `api`, a major when any is `data`. While the version is 0.x a
 * `data` change goes out as a minor, because 0.x keeps its major for the 1.0 release.
 */
export const requiredReleaseLevel = (changes: Change[], currentVersion: string): ReleaseLevel => {
  const impacts = new Set(changes.map((change) => change.impact));

  if (impacts.has(ChangeImpact.Data)) {
    return majorOf(currentVersion) >= 1 ? ReleaseLevel.Major : ReleaseLevel.Minor;
  }

  return impacts.has(ChangeImpact.Api) ? ReleaseLevel.Minor : ReleaseLevel.Patch;
};
