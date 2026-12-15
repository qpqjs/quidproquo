// `qpq go:docker`, asks the same questions as `qpq go`, then the platform's own
// questions (on AWS: how many builds and deploys run at once), then runs the
// platform driver's parallel containerized deploy (drivers without a docker
// strategy don't offer one). `--build-only` and `--from-build` split that run
// into a build half and a deploy half that can run on different machines.
import { CliError } from '../lib/CliError';
import { assertNoPositionalArgs, resolveDeployPlan, SERVICES_FLAG, STACKS_FLAG } from '../lib/deployPrompts';
import { BUILD_ONLY_FLAG, FROM_BUILD_FLAG, hasGoDockerModeFlag, promptGoDockerMode, resolveGoDockerMode } from '../lib/goDockerMode';
import { requireDriverCapability } from '../lib/requireDriverCapability';
import { resolveCommandContext } from '../lib/resolveCommandContext';
import { resolvePlatformQuestions } from '../lib/resolvePlatformQuestions';
import { runCommandWizard } from '../lib/runCommandWizard';
import { getPlatformQuestionFlags } from '../platforms';

/** Runs `qpq go:docker`. */
export const goDockerCommand = async (argv: string[]): Promise<void> => {
  assertNoPositionalArgs('go:docker', argv, ['--app', '--deployment', SERVICES_FLAG, STACKS_FLAG, ...getPlatformQuestionFlags()]);
  await runCommandWizard({
    commandName: 'go:docker',
    settle: async (wizard) => {
      const context = await resolveCommandContext(argv, { wizard });
      const goDocker = requireDriverCapability(context, 'goDocker', 'Use qpq go instead.');
      const { appName } = context;

      // What the run does comes first, since it decides what else to ask: a build-only run builds every service and
      // stack, so it asks nothing more. Only a platform that can split a run is asked; others always build and deploy.
      const canAsk = !!process.stdin.isTTY && !!process.stdout.isTTY && !!context.driver.goDockerCanSplit;
      const mode = hasGoDockerModeFlag(argv) || !canAsk ? resolveGoDockerMode(argv) : await promptGoDockerMode();

      const plan = await resolveDeployPlan(appName, argv, wizard, {
        servicesOnly: mode !== 'full',
        useAllWithoutAsking: mode === 'build-only',
      });

      // account, domain and bootstrap stacks deploy host-side through the workspace
      // CDK app in one step; there is no saved build to split them across.
      if (mode !== 'full' && (plan.kind === 'account' || plan.kind === 'bootstrap')) {
        throw new CliError(
          `${BUILD_ONLY_FLAG} and ${FROM_BUILD_FLAG} apply to service deploys only; account, domain and bootstrap deploy in one step.`,
        );
      }
      if (mode === 'build-only') {
        wizard.set(BUILD_ONLY_FLAG);
      }
      if (mode === 'from-build') {
        wizard.set(FROM_BUILD_FLAG);
      }

      const answers = await resolvePlatformQuestions(context.driver.goDockerQuestions ?? [], argv, wizard, { plan, mode });

      return { appName, goDocker, plan, mode, answers };
    },
    run: ({ appName, goDocker, plan, mode, answers }) => goDocker(appName, plan, mode, answers),
  });
};
