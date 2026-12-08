import { Change } from './Change';
import { ChangeImpact } from './ChangeImpact';

const IMPACTS_BIGGEST_FIRST = [ChangeImpact.Data, ChangeImpact.Api, ChangeImpact.None];

/** The order a release lists its changes in: the ones that need the most from an app first, then by id so the order never depends on the file system. */
export const sortChangesForRelease = (changes: Change[]): Change[] =>
  [...changes].sort((a, b) => IMPACTS_BIGGEST_FIRST.indexOf(a.impact) - IMPACTS_BIGGEST_FIRST.indexOf(b.impact) || a.id.localeCompare(b.id));
