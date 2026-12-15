// Single source of truth for every qpq command: its name, the one-line
// summary (shared by `qpq help` and the interactive menu) and a runner.
//
// Command modules are required lazily inside each runner so a simple
// `qpq help` doesn't pay for the whole toolchain, and so ts-node can be
// registered before any command module (or anything it requires) loads.
import { promptText } from '../lib/prompts';

export type CliCommand = {
  name: string;
  // Argument hint shown in the usage text, e.g. '[svc] [stack]'.
  usageArgs?: string;
  summary: string;
  // Extra usage-only detail lines, indented under the summary.
  usageExtra?: string[];
  // Menu-only: commands that need a positional argument (which the menu has
  // no argv to carry) gather it here before running.
  promptArgs?: () => Promise<string[]>;
  run: (commandArgv: string[]) => Promise<void>;
};

// `qpq hooks` needs a hook name; when launched from the menu there is no
// argv to pass it in, so ask.
const promptHookName = async (): Promise<string[]> => [
  await promptText('Hook name (runs qpq:<name>, or plain <name>, in every app/package that defines it):'),
];

/* eslint-disable @typescript-eslint/no-require-imports */
export const cliCommands: CliCommand[] = [
  {
    name: 'go',
    usageArgs: '[--services <s>] [--stacks <s>]',
    summary: 'Deploy services (interactive; platform from the deployment in deploy.config.json).',
    usageExtra: [
      'Questions not answered by a flag are asked full screen, with the command growing at the',
      'top; the finished command is printed to copy into CI. --services is all | a comma list |',
      'account | domain | bootstrap; --stacks is all|inf|api|web|views. All services with all',
      'stacks first deploys the domain and bootstrap stacks, then every service, and publishes',
      "federated backends. The account stack is only deployed with '--services account'.",
    ],
    run: (a) => require('../commands/go').goCommand(a),
  },
  {
    name: 'setup',
    summary: 'Take a cloud environment from empty to deployed: checked steps, run in order (interactive)',
    usageExtra: ["--check prints each step's status; --yes runs them all; --only <ids> runs a subset."],
    run: (a) => require('../commands/setup').setupCommand(a),
  },
  {
    name: 'deploy:identity',
    summary: 'Print what a pipeline needs to sign in to a deployment (on AWS: account, region, deploy role ARN)',
    usageExtra: ['Worked out from deploy.config.json; --github-output also writes them as GitHub Actions step outputs.'],
    run: (a) => require('../commands/deployIdentity').deployIdentityCommand(a),
  },
  {
    name: 'go:docker',
    usageArgs: '[--services <s>] [--stacks <s>]',
    summary: 'Same as go (same flags), but deploys in parallel via docker',
    usageExtra: [
      '--build-only builds and saves everything a deploy needs (no docker needed);',
      '--from-build deploys the chosen stack from that saved build without rebuilding',
      '(an api deploy also publishes the federated remote). One CI job per service and phase.',
      'On AWS also: --max-concurrent-builds <n|auto>, --max-concurrent-deploys <n|unlimited>,',
      'and with --from-build and one stack type, --batches <n> --batch <k> to deploy one of n',
      'groups of the services (sorted, dealt round robin), one CI matrix job per batch.',
    ],
    run: (a) => require('../commands/goDocker').goDockerCommand(a),
  },
  {
    name: 'go:dev',
    summary: 'Run the full local dev stack (api + web) in one process',
    run: (a) => require('../commands/goDev').goDevCommand(a),
  },
  {
    name: 'go:dev:api',
    summary: 'Run the local API dev server (hot reload)',
    run: (a) => require('../commands/goDevApi').goDevApiCommand(a),
  },
  {
    name: 'go:dev:web',
    summary: 'Run every views microfrontend dev server',
    run: (a) => require('../commands/goDevWeb').goDevWebCommand(a),
  },
  {
    name: 'migrate',
    usageArgs: '[app]',
    summary: 'Run pending migrations against the LOCAL dev store, once, then exit.',
    usageExtra: [
      'Deployed, migrations run on a stack update; nothing local ever deploys, so',
      'this is how you exercise one before shipping it. Records what it runs, so a',
      'second call is a no-op.',
    ],
    run: (a) => require('../commands/migrate').migrateCommand(a),
  },
  {
    name: 'teardown',
    summary: 'Destroy web/api/inf stacks for selected services (interactive)',
    run: (a) => require('../commands/teardown').teardownCommand(a),
  },
  {
    name: 'clear-resources',
    summary: 'Empty selected buckets/tables (data only, stacks untouched; interactive)',
    run: (a) => require('../commands/clearResources').clearResourcesCommand(a),
  },
  {
    name: 'synth',
    usageArgs: '[service]',
    summary: 'Synth QPQ configs to dist/apps/<app>/infrastructure',
    run: (a) => require('../commands/synth').synthCommand(a),
  },
  {
    name: 'prep',
    summary: 'Regenerate apps/<app>/tsconfig.federated.json',
    run: (a) => require('../commands/prep').prepCommand(a),
  },
  {
    name: 'publish',
    summary: 'Build + upload + deploy federated remotes',
    run: (a) => require('../commands/publish').publishCommand(a),
  },
  {
    name: 'publish:build',
    summary: 'Build federated remotes locally',
    run: (a) => require('../commands/publish').publishBuildCommand(a),
  },
  {
    name: 'publish:upload',
    summary: 'Upload built version dirs (nothing goes live)',
    run: (a) => require('../commands/publish').publishUploadCommand(a),
  },
  {
    name: 'publish:deploy',
    summary: 'Flip manifests to the uploaded versions',
    run: (a) => require('../commands/publish').publishDeployCommand(a),
  },
  {
    name: 'script:new',
    usageArgs: '<dir>',
    summary: 'Write a user-script template project (src/main.ts exporting functions) into a new directory',
    run: (a) => require('../commands/scriptNew').scriptNewCommand(a),
  },
  {
    name: 'script:build',
    usageArgs: '<dir> [--out <dir>] [--source-map]',
    summary: 'Bundle a user-script project into one main.js that askUserScriptExecute loads from a drive (--source-map embeds the map in it)',
    run: (a) => require('../commands/scriptBuild').scriptBuildCommand(a),
  },
  {
    name: 'script:builder-layer',
    usageArgs: '[--arch arm64|x86_64]',
    summary: 'Install rspack for the lambda architecture (default arm64) into the user-script builder layer, for services that build user scripts',
    run: (a) => require('../commands/scriptBuilderLayer').scriptBuilderLayerCommand(a),
  },
  {
    name: 'check:circular',
    summary: 'Scan workspace sources for circular imports (fails on cycles; --warn to only report)',
    run: (a) => require('../commands/checkCircular').checkCircularCommand(a),
  },
  {
    name: 'hooks',
    usageArgs: '<name>',
    summary: 'Run qpq:<name> (or plain <name>) in every app/package that defines it (dependency ordered, parallel; --jobs=N)',
    promptArgs: promptHookName,
    run: (a) => require('../commands/hooks').hooksCommand(a),
  },
];
/* eslint-enable @typescript-eslint/no-require-imports */

// Width of the "name [args]" column in the usage text.
const usageColumnWidth = 17;

/**
 * Builds the help text for `qpq`: a header, the usage lines, then one line per command
 * (name and arguments in a fixed-width column, followed by its summary and any extra lines).
 */
export const buildUsage = (): string => {
  const commandLines = cliCommands.flatMap((command) => {
    const nameAndArgs = command.usageArgs ? `${command.name} ${command.usageArgs}` : command.name;
    const extraLines = (command.usageExtra ?? []).map((line) => `  ${''.padEnd(usageColumnWidth)}${line}`);
    return [`  ${nameAndArgs.padEnd(usageColumnWidth)}${command.summary}`, ...extraLines];
  });

  return [
    'qpq — build, dev and deploy orchestration for QPQ apps',
    '',
    'Usage: qpq <command> [--app <name>] [--deployment <name>]',
    '       qpq            (no command opens an interactive menu)',
    '',
    'Commands:',
    ...commandLines,
    '',
  ].join('\n');
};
