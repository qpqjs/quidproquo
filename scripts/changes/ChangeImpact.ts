/**
 * What a change means for an app on the previous release.
 * The values are stored in the changes files and read by other tools, so a member's value must never change.
 */
export enum ChangeImpact {
  /** Nothing breaks. */
  None = 'none',
  /** Code that calls the packages has to change. Stored data is fine. */
  Api = 'api',
  /** Stored data or deployed resources change, so the app has to be deployed. The change's `deploy` says how soon. */
  Data = 'data',
}
