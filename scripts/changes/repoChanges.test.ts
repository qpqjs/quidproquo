import { join } from 'path';
import { describe, expect, it } from 'vitest';

import { loadChangesInput } from './loadChangesInput';
import { validateChanges } from './validateChanges';

// The record in this checkout, not a fixture: this is what makes `npm test` fail on a bad
// changes file, so a release and every pull request are held to it.
describe('the changes record in this repo', () => {
  it('is valid (run `npm run check:changes` for the same list)', () => {
    expect(validateChanges(loadChangesInput(join(__dirname, '..', '..')))).toEqual([]);
  });
});
