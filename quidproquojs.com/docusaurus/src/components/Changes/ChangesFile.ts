import { ChangeImpact } from './ChangeImpact';

/** One change someone using the packages would notice, as `changes/change.schema.json` describes it. */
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
};

/** One released version and the changes it carried. */
export type ChangesRelease = {
  version: string;
  date: string;
  changes: Change[];
};

/** The contents of the repo's `changes/changes.json`: every released version, newest first. */
export type ChangesFile = {
  releases: ChangesRelease[];
};
