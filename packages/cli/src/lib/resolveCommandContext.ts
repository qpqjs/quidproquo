import { QpqAppDeployment, QpqDeployEnvVar } from '@qpqjs/core';

import { getPlatformDriver, QpqPlatformDriver } from '../platforms';
import { CommandWizard } from './commandWizard';
import { resolveAppSelection } from './resolveAppSelection';
import { resolveDeployment } from './resolveDeployment';

export type CommandContext = {
  appName: string;
  deploymentName: string;
  deployment: QpqAppDeployment;
  driver: QpqPlatformDriver;
};

export type ResolveCommandContextOptions = {
  // The env var the command honours for the app name when no --app is given.
  appEnvVar?: string;
  // When given, the settled --app and --deployment are recorded on it, auto-picked ones included.
  wizard?: CommandWizard;
};

// The one preamble for every deploy-facing command: which app, which entry of its
// deploy.config.json (primed into the environment), and the platform driver that entry names.
export const resolveCommandContext = async (argv: string[], options: ResolveCommandContextOptions = {}): Promise<CommandContext> => {
  const appName = await resolveAppSelection({ argv, envVar: options.appEnvVar ?? QpqDeployEnvVar.deployAppName });
  options.wizard?.set('--app', appName);
  const { deploymentName, deployment } = await resolveDeployment(argv, appName);
  options.wizard?.set('--deployment', deploymentName);

  return { appName, deploymentName, deployment, driver: getPlatformDriver(deployment.platform) };
};
