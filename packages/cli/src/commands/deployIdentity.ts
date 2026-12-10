import fs from 'fs';

import { hasArgFlag } from '../lib/args';
import { CliError } from '../lib/CliError';
import { createOutput } from '../lib/createOutput';
import { formatGithubOutput } from '../lib/formatGithubOutput';
import { requireDriverCapability } from '../lib/requireDriverCapability';
import { resolveCommandContext } from '../lib/resolveCommandContext';

const out = createOutput('deploy:identity');

/**
 * `qpq deploy:identity`: prints what a pipeline needs to sign in to a deployment's platform (on
 * AWS the account, region and deploy role ARN), worked out from deploy.config.json so the
 * pipeline does not keep its own copy. `--github-output` also appends the values to the file
 * named by `GITHUB_OUTPUT`, which makes them outputs of the GitHub Actions step running it.
 */
export const deployIdentityCommand = async (argv: string[]): Promise<void> => {
  const context = await resolveCommandContext(argv);
  const deployIdentity = requireDriverCapability(context, 'deployIdentity');

  const identity = await deployIdentity(context.appName, context.deploymentName);

  for (const [name, value] of Object.entries(identity)) {
    out.log(`${name}=${value}`);
  }

  if (!hasArgFlag(argv, '--github-output')) {
    return;
  }

  const githubOutputPath = process.env.GITHUB_OUTPUT;
  if (!githubOutputPath) {
    throw new CliError('--github-output needs the GITHUB_OUTPUT environment variable, which GitHub Actions sets for every step.');
  }

  fs.appendFileSync(githubOutputPath, formatGithubOutput(identity));
};
