// The deploy plan questions shared by `qpq go` and `qpq go:docker`: which services (or the account, domain or
// bootstrap stack), then which stacks. Each comes from its flag (--services, --stacks) or, on a terminal, a question.
//
// A full deploy (every service, every stack) also deploys the app's domain and
// bootstrap stacks first, so one command brings the whole environment up to
// date. The account stack is the one stack that is only ever deployed by asking
// for it by name.
import { getArgValue, getPositionalArgs } from './args';
import { CliError } from './CliError';
import { CommandWizard } from './commandWizard';
import { createOutput } from './createOutput';
import { getServiceNames } from './discovery';
import { getDeployTargetLabel } from './getDeployTargetLabel';
import { promptSelect, promptTypedConfirmation, promptYesNo } from './prompts';

const out = createOutput('deploy-prompts');

export type StackType = 'all' | 'inf' | 'api' | 'web' | 'views';

const STACK_TYPES: StackType[] = ['all', 'inf', 'api', 'web', 'views'];

export type DeployPlan =
  | { kind: 'cancelled' }
  // Deploy only the account-level guardrails stack (one per AWS account).
  | { kind: 'account'; appName: string }
  // Deploy the bootstrap stack (and optionally the domain stack first).
  | { kind: 'bootstrap'; appName: string; includeDomain: boolean }
  // Deploy the selected stacks for the selected services.
  | {
      kind: 'services';
      appName: string;
      services: string[];
      stacks: StackType;
      // Deploy the domain stack, then the bootstrap stack, ahead of the services.
      withDomainAndBootstrap: boolean;
    };

/**
 * Whether a services deploy also deploys the domain and bootstrap stacks: only a full one, where
 * 'all' was asked for on both sides. Naming every service one by one, or picking one stack, stays
 * a services-only deploy.
 */
export const isFullDeploy = (allServicesChosen: boolean, stacks: StackType): boolean => allServicesChosen && stacks === 'all';

/** The flag naming what to deploy: `all`, a comma list of services, `account`, `domain` or `bootstrap`. */
export const SERVICES_FLAG = '--services';
/** The flag naming which stacks of the chosen services to deploy. */
export const STACKS_FLAG = '--stacks';

/** The values of --services that are not service names. Each is also offered, bracketed, at the services question. */
enum ServicesChoice {
  All = 'all',
  Account = 'account',
  Domain = 'domain',
  Bootstrap = 'bootstrap',
}

/** Whether questions can be asked: both ends must be a terminal. */
const isInteractive = (): boolean => !!process.stdin.isTTY && !!process.stdout.isTTY;

/**
 * Refuses positional arguments: `qpq go all all` did not say which `all` was which, so services and stacks are
 * named flags. `valueFlags` are the command's flags that take a value, so their values are not mistaken for positionals.
 */
export const assertNoPositionalArgs = (commandName: string, argv: string[], valueFlags: string[]): void => {
  const positionals = getPositionalArgs(argv, valueFlags);

  if (positionals.length > 0) {
    throw new CliError(
      `qpq ${commandName} takes no positional arguments (got: ${positionals.join(' ')}). ` +
        `Name them: ${SERVICES_FLAG} <all|a,b|account|domain|bootstrap> ${STACKS_FLAG} <${STACK_TYPES.join('|')}>`,
    );
  }
};

/**
 * Asks which services to deploy, one at a time, until the user stops or picks a choice that stands alone (all,
 * account, domain, bootstrap). The wizard's --services grows with each pick. Returns the --services value.
 */
const promptServices = async (appName: string, wizard: CommandWizard, withoutAccount: boolean): Promise<string> => {
  const allServices = getServiceNames(appName);
  const standAlone = [ServicesChoice.All, ServicesChoice.Account, ServicesChoice.Domain, ServicesChoice.Bootstrap];
  // Bracketed so the choices that are not services can't be mistaken for one.
  const label = (choice: ServicesChoice): string => (choice === ServicesChoice.Bootstrap ? '[ bootstrap environment ]' : `[ ${choice} ]`);

  const picked: string[] = [];

  do {
    const others = standAlone.slice(1).filter((choice) => !withoutAccount || choice !== ServicesChoice.Account).map(label);
    const choices = picked.length === 0 ? [label(ServicesChoice.All), ...allServices, ...others] : allServices;
    const answer = await promptSelect('Select services to deploy', choices);
    const standAloneChoice = standAlone.find((choice) => label(choice) === answer);

    if (standAloneChoice) {
      return standAloneChoice;
    }

    picked.push(answer);
    wizard.set(SERVICES_FLAG, [...new Set(picked)].join(','));
  } while (await promptYesNo('Do you want to deploy another service?'));

  return [...new Set(picked)].join(',');
};

/** Parses a --services value into the plan it stands for, checking every named service exists. Stacks are settled after. */
const parseServices = (appName: string, servicesArg: string): DeployPlan | { kind: 'pending'; services: string[]; allServicesChosen: boolean } => {
  if (servicesArg === ServicesChoice.Account) {
    return { kind: 'account', appName };
  }
  if (servicesArg === ServicesChoice.Domain) {
    return { kind: 'bootstrap', appName, includeDomain: true };
  }
  if (servicesArg === ServicesChoice.Bootstrap) {
    return { kind: 'bootstrap', appName, includeDomain: false };
  }

  const allServices = getServiceNames(appName);
  const allServicesChosen = servicesArg === ServicesChoice.All;
  const services = allServicesChosen
    ? allServices
    : servicesArg
        .split(',')
        .map((service) => service.trim())
        .filter(Boolean);

  const unknownServices = services.filter((service) => !allServices.includes(service));
  if (unknownServices.length > 0 || services.length === 0) {
    throw new CliError(`Unknown service(s): ${unknownServices.join(', ') || servicesArg}. Valid services: ${allServices.join(', ')}`);
  }

  return { kind: 'pending', services: [...new Set(services)], allServicesChosen };
};

/** How resolveDeployPlan asks. */
export type ResolveDeployPlanOptions = {
  /** Leave the account stack out of the question (a go:docker deploy from a saved build, which cannot deploy it). */
  withoutAccount?: boolean;
  /** Take all services and all stacks for whichever flag is missing, without asking (a build-only run builds everything). */
  useAllWithoutAsking?: boolean;
};

/**
 * Settles the deploy plan from --services and --stacks, asking for whichever is missing on a terminal. Headless, a
 * missing --services is an error and a missing --stacks means all. Each answer is recorded on the wizard.
 * `all` services with `all` stacks is a full deploy: the domain and bootstrap stacks go first, then every service.
 */
export const resolveDeployPlan = async (
  appName: string,
  argv: string[],
  wizard: CommandWizard,
  options: ResolveDeployPlanOptions = {},
): Promise<DeployPlan> => {
  const interactive = isInteractive() && !options.useAllWithoutAsking;
  const servicesArg =
    getArgValue(argv, SERVICES_FLAG) ??
    (options.useAllWithoutAsking ? ServicesChoice.All : interactive ? await promptServices(appName, wizard, !!options.withoutAccount) : undefined);

  if (!servicesArg) {
    throw new CliError(`Missing ${SERVICES_FLAG}. Pass ${SERVICES_FLAG} <all|a,b|account|domain|bootstrap> (and ${STACKS_FLAG} <${STACK_TYPES.join('|')}>).`);
  }

  const parsed = parseServices(appName, servicesArg);
  wizard.set(SERVICES_FLAG, servicesArg);

  if (parsed.kind !== 'pending') {
    return parsed;
  }

  const stacksArg = getArgValue(argv, STACKS_FLAG) ?? (interactive ? await promptSelect('Stacks to deploy', STACK_TYPES) : 'all');
  if (!STACK_TYPES.includes(stacksArg as StackType)) {
    throw new CliError(`Unknown stacks '${stacksArg}'. Valid stacks: ${STACK_TYPES.join(', ')}`);
  }
  const stacks = stacksArg as StackType;
  wizard.set(STACKS_FLAG, stacks);

  return {
    kind: 'services',
    appName,
    services: parsed.services,
    stacks,
    withDomainAndBootstrap: isFullDeploy(parsed.allServicesChosen, stacks),
  };
};

export type TeardownPlan =
  | { kind: 'cancelled' }
  // Destroy the web, api and inf stacks for the selected services.
  | { kind: 'services'; appName: string; services: string[] };

// The question flow for `qpq teardown`: pick services, then type the deploy
// target back to confirm, destroying inf stacks takes user data (key value
// stores, user directories) with it, so a y/n prompt isn't enough friction.
export const promptTeardownPlan = async (appName: string): Promise<TeardownPlan> => {
  const deployInfo = getDeployTargetLabel();

  let services: string[] = [];

  do {
    const allServices = getServiceNames(appName);
    const allText = '[ all ]';

    const service = await promptSelect('Select services to tear down', [allText, ...allServices]);

    if (service === allText) {
      services = allServices;
      break;
    }

    services.push(service);
  } while (await promptYesNo('Do you want to tear down another service?'));

  services = [...new Set(services)];

  out.log(`\nThis will DESTROY the web, api and inf stacks (including all stored data) for: ${services.join(', ')}`);
  if (!(await promptTypedConfirmation(deployInfo))) {
    return { kind: 'cancelled' };
  }

  return { kind: 'services', appName, services };
};
