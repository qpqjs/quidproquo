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
};
