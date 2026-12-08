import { ChangeDeploy } from './ChangeDeploy';
import { ChangeImpact } from './ChangeImpact';

/** One change someone using the packages would notice. Its shape is set by `changes/change.schema.json`. */
export type Change = {
  id: string;
  title: string;
  impact: ChangeImpact;
  packages: string[];
  description: string;
  upgradePath?: string;
  detect?: string;
  verify?: string;
  needsDecision?: boolean;
  /** `data` changes only: whether the app has to be deployed on this release before it upgrades any further. */
  deploy?: ChangeDeploy;
  /** The ids of earlier changes that have to be deployed, with their steps finished, before this release is installed. */
  requiresDeployed?: string[];
};
