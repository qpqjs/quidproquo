/**
 * What a change means for an app on the previous release. The values are the ones stored in the
 * repo's `changes/changes.json` (see `changes/change.schema.json`), so a member's value must never change.
 */
export enum ChangeImpact {
  /** Nothing breaks. */
  None = 'none',
  /** Code that calls the packages has to change. Stored data is fine. */
  Api = 'api',
  /** Stored data or deployed resources change, so the app has to be deployed. The change's `deploy` says how soon. */
  Data = 'data',
}
