import os from 'os';

import { PlatformAnswers, PlatformQuestion, PlatformQuestionContext } from '../types';

/** Answer for --max-concurrent-builds: one build per core of the machine running it. */
const AUTO = 'auto';
/** Answer for --max-concurrent-deploys: no limit (deploys mostly wait on CloudFormation). */
const UNLIMITED = 'unlimited';

/** A check that accepts a whole number of 1 or more, or the one word given. */
const positiveIntegerOr =
  (word: string) =>
  (value: string): string | true =>
    value === word || /^[1-9][0-9]*$/.test(value) ? true : `use a whole number of 1 or more, or '${word}'`;

/** A check that accepts a whole number of 1 or more. */
const positiveInteger = (value: string): string | true => (/^[1-9][0-9]*$/.test(value) ? true : 'use a whole number of 1 or more');

/**
 * Batches split a deploy of one stack type across several runs (a CI matrix job each), by service. They only make
 * sense when deploying named stacks of services from a saved build: `--stacks all` would let one batch's api stack
 * start before another batch's inf stack, so each stack type is its own pipeline phase instead.
 */
const canBatch = ({ plan, mode }: PlatformQuestionContext): boolean => mode === 'from-build' && plan.kind === 'services' && plan.stacks !== 'all';

/** Why batches do not apply, for the error when --batches or --batch is given where they cannot be used. */
const CAN_BATCH_TEXT = 'batches need --from-build, services (not account, domain or bootstrap) and one --stacks type (not all)';

/** The questions `qpq go:docker` asks on AWS: how many local builds and how many deploy containers run at once. */
export const awsGoDockerQuestions: PlatformQuestion[] = [
  {
    key: 'maxConcurrentBuilds',
    flag: '--max-concurrent-builds',
    envVar: 'GO_DOCKER_BUILD_CONCURRENCY',
    message: `Most builds and synths to run at once ('${AUTO}' is one per core)`,
    defaultValue: AUTO,
    validate: positiveIntegerOr(AUTO),
    when: ({ mode }) => mode !== 'from-build',
    whenText: 'a deploy from a saved build builds nothing',
  },
  {
    key: 'maxConcurrentDeploys',
    flag: '--max-concurrent-deploys',
    envVar: 'GO_DOCKER_DEPLOY_CONCURRENCY',
    message: `Most deploy containers to run at once ('${UNLIMITED}' for no limit)`,
    defaultValue: UNLIMITED,
    validate: positiveIntegerOr(UNLIMITED),
    when: ({ mode }) => mode !== 'build-only',
    whenText: 'a build-only run deploys nothing',
  },
  {
    key: 'batches',
    flag: '--batches',
    message: 'How many batches to split the services into (each batch is its own run, such as a CI matrix job)',
    defaultValue: '1',
    validate: positiveInteger,
    when: canBatch,
    whenText: CAN_BATCH_TEXT,
    skippedNote: ({ plan, mode }) => {
      if (plan.kind !== 'services' || mode === 'build-only') {
        return undefined;
      }
      if (mode !== 'from-build') {
        return 'no batches: they are only for deploying a saved build (--from-build)';
      }
      return 'no batches: they need one stack type, not all, so every inf stack lands before any api stack';
    },
  },
  {
    key: 'batch',
    flag: '--batch',
    message: 'Which batch this run deploys (1 is the first)',
    defaultValue: '1',
    validate: (value, answers) => {
      const check = positiveInteger(value);
      const batches = Number(answers.batches ?? '1');
      return check !== true || Number(value) <= batches ? check : `there are ${batches} batches, so use 1 to ${batches}`;
    },
    when: (context) => canBatch(context) && Number(context.answers.batches ?? '1') > 1,
    whenText: `${CAN_BATCH_TEXT}, and --batches above 1`,
  },
];

/** How many builds and deploys `go:docker` runs at once on AWS, and which batch of the services this run deploys. */
export type AwsGoDockerRunSettings = {
  builds: number;
  deploys: number;
  batches: number;
  /** 1 based. */
  batch: number;
};

/** Turns the answers to awsGoDockerQuestions into numbers: 'auto' builds is the core count, 'unlimited' deploys is Infinity, no batches is batch 1 of 1. */
export const getAwsGoDockerRunSettings = (answers: PlatformAnswers): AwsGoDockerRunSettings => {
  const builds = answers.maxConcurrentBuilds ?? AUTO;
  const deploys = answers.maxConcurrentDeploys ?? UNLIMITED;

  return {
    builds: builds === AUTO ? os.availableParallelism() : Number(builds),
    deploys: deploys === UNLIMITED ? Infinity : Number(deploys),
    batches: Number(answers.batches ?? '1'),
    batch: Number(answers.batch ?? '1'),
  };
};
