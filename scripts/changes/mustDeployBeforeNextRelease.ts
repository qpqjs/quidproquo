import { Change } from './Change';
import { ChangeDeploy } from './ChangeDeploy';
import { ChangeImpact } from './ChangeImpact';

/**
 * Whether an app has to be deployed on this change's release before it upgrades any further. True for a `data`
 * change unless it says it can go out with a later release, so a change that says nothing is treated the safe way.
 */
export const mustDeployBeforeNextRelease = (change: Change): boolean =>
  change.impact === ChangeImpact.Data && change.deploy !== ChangeDeploy.WithAnyLaterRelease;
