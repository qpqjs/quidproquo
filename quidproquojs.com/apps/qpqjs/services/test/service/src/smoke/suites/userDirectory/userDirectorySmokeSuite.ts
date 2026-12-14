import { SmokeSuite } from '../../harness/types/SmokeSuite';
import { defineUserDirectorySmoke } from './config/defineUserDirectorySmoke';
import { askRunUserDirectoryDisplayNameTest } from './logic/askRunUserDirectoryDisplayNameTest';

/** Signs a user in to a directory on the current setup and checks the token names them by email. */
export const userDirectorySmokeSuite: SmokeSuite = {
  defineConfig: defineUserDirectorySmoke,
  tests: [{ name: 'userDirectoryDisplayName', askRun: askRunUserDirectoryDisplayNameTest }],
};
