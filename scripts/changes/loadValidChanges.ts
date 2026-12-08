import { Change } from './Change';
import { ChangesFile } from './ChangesFile';
import { loadChangesInput } from './loadChangesInput';
import { validateChanges } from './validateChanges';

/** The changes record of a checkout, parsed. */
export type ValidChanges = {
  changesFile: ChangesFile;
  next: Change[];
};

/** Reads the changes record of the checkout at `root`, and throws with every problem listed when it is not valid. */
export const loadValidChanges = (root: string): ValidChanges => {
  const input = loadChangesInput(root);
  const problems = validateChanges(input);

  if (problems.length > 0) {
    throw new Error(`changes/ has ${problems.length} problem(s):\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
  }

  return {
    changesFile: JSON.parse(input.changesFile.text),
    next: input.nextFiles.map((file) => JSON.parse(file.text)),
  };
};
