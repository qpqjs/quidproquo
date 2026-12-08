/** The part of the version a release bumps. The values are the ones `npm version` and the release workflow take. */
export enum ReleaseLevel {
  /** Nothing breaks. */
  Patch = 'patch',
  /** Code written against the last release has to change. */
  Minor = 'minor',
  /** Stored data or deployed resources change, so each of these is deployed before upgrading further. */
  Major = 'major',
}
