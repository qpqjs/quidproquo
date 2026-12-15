import { QpqAppDeployment } from '@qpqjs/core';

import { ClearResourcesPlan } from '../lib/clearResourcesPlan';
import { DeployIdentity } from '../lib/DeployIdentity';
import { DeployPlan, TeardownPlan } from '../lib/deployPrompts';
import { GoDockerMode } from '../lib/goDockerMode';
import { SetupStep } from '../lib/setupStep';

/**
 * A question a platform asks for one of its commands, after the app, deployment and deploy plan are settled, so
 * different platforms can ask different things. The answer comes from the flag, then the env var, then the question
 * on a terminal, then the default headless. Answers are strings; the driver parses its own.
 */
export type PlatformQuestion = {
  /** The key the answer is stored under in the answers the driver receives. */
  key: string;
  /** The flag that answers it, such as `--max-concurrent-deploys`. */
  flag: string;
  /** An env var that also answers it, read when the flag is not given. */
  envVar?: string;
  message: string;
  defaultValue: string;
  /** Returns an error message for a bad answer, or true. Gets the earlier answers, for checks that depend on them. */
  validate: (value: string, answers: PlatformAnswers) => string | true;
  /** Whether the question applies, given the run so far. Left out, it always does. A flag given where it does not apply is an error. */
  when?: (context: PlatformQuestionContext) => boolean;
  /** Why it does not apply, for the error when its flag is given anyway. */
  whenText?: string;
  /** When the question is skipped on a terminal, a note saying why, shown under the command; undefined for no note. */
  skippedNote?: (context: PlatformQuestionContext) => string | undefined;
};

/** What a platform question can see when deciding whether it applies: the deploy plan, the go:docker mode and the earlier answers. */
export type PlatformQuestionContext = {
  plan: DeployPlan;
  mode: GoDockerMode;
  answers: PlatformAnswers;
};

/** A platform's answers to its own questions, by question key. */
export type PlatformAnswers = Record<string, string>;

export enum QpqDeployPlatform {
  aws = 'aws',
  docker = 'docker',
}

// A deploy platform driver, everything that happens after "what to deploy"
// has been decided. `qpq go` resolves the app + deployment, prompts the plan,
// then hands off here; the platform comes from the deployment's entry in
// apps/<app>/deploy.config.json, so an app can move platforms with a config
// change instead of a different command.
export type QpqPlatformDriver = {
  // Check the deployment's platformSettings and prime the platform's identity
  // env vars from them. Throws when the entry is incomplete. Runs before any
  // infrastructure.ts is required, since service configs read those vars at load.
  prepareDeployment: (deploymentName: string, deployment: QpqAppDeployment) => void;

  // Sequential deploy (`qpq go`).
  go: (appName: string, plan: DeployPlan) => Promise<void>;

  // Parallel containerized deploy (`qpq go:docker`), optional; drivers that
  // have no docker strategy simply omit it. The mode splits the run into a
  // build half and a deploy half (`--build-only` / `--from-build`); a driver
  // whose build and deploy cannot be separated refuses anything but 'full'.
  goDocker?: (appName: string, plan: DeployPlan, mode: GoDockerMode, answers: PlatformAnswers) => Promise<void>;

  // The platform's own questions for `qpq go:docker`, asked after the deploy plan (concurrency on AWS).
  goDockerQuestions?: PlatformQuestion[];

  // Whether `qpq go:docker` can split into a build run and a deploy run (--build-only / --from-build).
  // When it can, the wizard asks what the run does; otherwise it always builds and deploys.
  goDockerCanSplit?: boolean;

  // Destroy the web/api/inf stacks for selected services (`qpq teardown`):
  // optional; drivers with no teardown strategy simply omit it.
  teardown?: (appName: string, plan: TeardownPlan) => Promise<void>;

  // Empty the stored data of selected resources without touching the stacks
  // (`qpq clear-resources`), optional; drivers with no strategy omit it.
  clearResources?: (appName: string, plan: ClearResourcesPlan) => Promise<void>;

  // The ordered checklist that takes an empty cloud environment to a deployed
  // one (`qpq setup`), optional; drivers with nothing to set up omit it.
  setupSteps?: (appName: string, deploymentName: string) => Promise<SetupStep[]>;

  // What a pipeline needs to sign in to the deployment (`qpq deploy:identity`), derived from
  // its deploy.config.json entry alone, optional; drivers with nothing to sign in to omit it.
  deployIdentity?: (appName: string, deploymentName: string) => Promise<DeployIdentity>;

  // Federated remote publishing (`qpq publish[:build|:upload|:deploy]`).
  publish: (appName: string, serviceNames: string[]) => Promise<void>;
  publishBuild: (appName: string, serviceNames: string[]) => Promise<void>;
  publishUpload: (appName: string, serviceNames: string[]) => Promise<void>;
  publishDeploy: (appName: string, serviceNames: string[]) => Promise<void>;
};
