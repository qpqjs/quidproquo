/** A file as read from disk: its name, for messages, and its text. */
export type ChangesTextFile = {
  fileName: string;
  text: string;
};

/** Everything the changes check reads, already loaded, so the check itself touches no files. */
export type ChangesInput = {
  /** `changes/changes.json`. */
  changesFile: ChangesTextFile;
  /** Every file in `changes/next/`, whatever its extension. */
  nextFiles: ChangesTextFile[];
  /** `changes/change.schema.json`, parsed. */
  changeSchema: object;
  /** `changes/changes.schema.json`, parsed. */
  changesSchema: object;
  /** The name of every package the monorepo publishes. */
  packageNames: string[];
};
