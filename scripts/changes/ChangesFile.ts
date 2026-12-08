import { Change } from './Change';

/** One released version and the changes it carried. */
export type ChangesRelease = {
  version: string;
  date: string;
  changes: Change[];
};

/** The contents of `changes/changes.json`: every released version, newest first. */
export type ChangesFile = {
  releases: ChangesRelease[];
};
