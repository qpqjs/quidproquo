/**
 * When an app has to be deployed for a `data` change.
 * The values are stored in the changes files and read by other tools, so a member's value must never change.
 */
export enum ChangeDeploy {
  /** The app has to be deployed on this release, in every environment, before it upgrades any further. */
  BeforeNextRelease = 'before-next-release',
  /** The change needs a deploy, but it can go out with any later release: nothing after it relies on it being deployed first. */
  WithAnyLaterRelease = 'with-any-later-release',
}
