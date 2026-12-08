import path from 'path';

import { readJsonFile } from '../lib/readJsonFile';
import { writeJsonFile } from '../lib/writeJsonFile';
import { CreateQpqAppStep } from '../types';

// quidproquojs.com lives beside the quidproquo monorepo and consumes it via
// file:../ refs; a generated app lives anywhere, so those become registry
// versions pinned to create-qpq-app's own version; the whole family is
// published in lockstep, so the versions always exist together. The range is
// `~`, patches only: a quidproquo minor can break the API, so `^` would let a
// plain install pull in a breaking release.
export const pinRegistryVersions: CreateQpqAppStep = {
  name: 'Pinning quidproquo versions',

  /**
   * Rewrites the generated app's package.json so every quidproquo package that
   * points at a local folder (`file:`) points at `~<ownVersion>` instead.
   */
  run: async ({ targetDirectory, ownVersion }) => {
    const packageJsonPath = path.join(targetDirectory, 'package.json');
    const packageJson = readJsonFile(packageJsonPath);

    for (const dependencyBlock of [packageJson.dependencies, packageJson.devDependencies]) {
      for (const [name, version] of Object.entries(dependencyBlock ?? {})) {
        // Same rule as isQpqPackageName in @qpqjs/core, which this package does not depend on.
        if ((name === 'quidproquo' || name.startsWith('@qpqjs/')) && String(version).startsWith('file:')) {
          dependencyBlock[name] = `~${ownVersion}`;
        }
      }
    }

    writeJsonFile(packageJsonPath, packageJson);
  },
};
