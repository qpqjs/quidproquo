// `qpq go`, interactive deploy. Resolves the app + deployment (whose entry in
// apps/<app>/deploy.config.json names the platform), settles the deploy plan, then
// hands off to the platform driver. Questions run through the command wizard, which
// prints the finished command before running it.
import { assertNoPositionalArgs, resolveDeployPlan, SERVICES_FLAG, STACKS_FLAG } from '../lib/deployPrompts';
import { resolveCommandContext } from '../lib/resolveCommandContext';
import { runCommandWizard } from '../lib/runCommandWizard';

/** Runs `qpq go`. */
export const goCommand = async (argv: string[]): Promise<void> => {
  assertNoPositionalArgs('go', argv, ['--app', '--deployment', SERVICES_FLAG, STACKS_FLAG]);

  await runCommandWizard({
    commandName: 'go',
    settle: async (wizard) => {
      const { appName, driver } = await resolveCommandContext(argv, { wizard });
      const plan = await resolveDeployPlan(appName, argv, wizard);
      return { appName, driver, plan };
    },
    run: ({ appName, driver, plan }) => driver.go(appName, plan),
  });
};
