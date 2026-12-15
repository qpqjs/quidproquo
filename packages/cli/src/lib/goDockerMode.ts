import { hasArgFlag } from './args';
import { promptSelectDetailed } from './prompts';

/** Which half of `qpq go:docker` a run performs: both, the build and save, or the deploy from a saved build. */
export type GoDockerMode = 'full' | 'build-only' | 'from-build';

export const BUILD_ONLY_FLAG = '--build-only';
export const FROM_BUILD_FLAG = '--from-build';

/** Whether the argv names the mode itself (either flag), so it need not be asked. */
export const hasGoDockerModeFlag = (argv: string[]): boolean => hasArgFlag(argv, BUILD_ONLY_FLAG) || hasArgFlag(argv, FROM_BUILD_FLAG);

/** Asks what this go:docker run does: build and deploy, build only, or deploy a saved build. */
export const promptGoDockerMode = (): Promise<GoDockerMode> =>
  promptSelectDetailed<GoDockerMode>('What should this run do?', [
    { name: 'Build and deploy', value: 'full', description: 'Build everything here, then deploy it' },
    { name: 'Build only', value: 'build-only', description: `Build and save it for a later deploy (${BUILD_ONLY_FLAG}); no docker needed` },
    {
      name: 'Deploy a saved build',
      value: 'from-build',
      description: `Deploy what a build-only run saved (${FROM_BUILD_FLAG}); can be split into batches`,
    },
  ]);

/** Reads the mode off the command's argv. Throws when both flags are given, since one run cannot be both halves. */
export const resolveGoDockerMode = (argv: string[]): GoDockerMode => {
  const buildOnly = hasArgFlag(argv, BUILD_ONLY_FLAG);
  const fromBuild = hasArgFlag(argv, FROM_BUILD_FLAG);

  if (buildOnly && fromBuild) {
    throw new Error(`${BUILD_ONLY_FLAG} and ${FROM_BUILD_FLAG} are exclusive: build on one run, deploy on another`);
  }
  if (buildOnly) {
    return 'build-only';
  }
  if (fromBuild) {
    return 'from-build';
  }
  return 'full';
};
