/**
 * When an app has to be deployed for a `data` change, as `changes/change.schema.json` describes it.
 * The values come from the changes file, so a member's value must never change.
 */
export enum ChangeDeploy {
  /** The app has to be deployed on this release, in every environment, before it upgrades any further. */
  BeforeNextRelease = 'before-next-release',
  /** The change needs a deploy, but it can go out with any later release. */
  WithAnyLaterRelease = 'with-any-later-release',
}
