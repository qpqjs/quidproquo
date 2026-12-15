import { describe, expect, it } from 'vitest';

import { awsGoDockerQuestions, getAwsGoDockerRunSettings } from './goDockerQuestions';

describe('awsGoDockerQuestions', () => {
  it('refuses a batch past the number of batches', () => {
    const batch = awsGoDockerQuestions.find((question) => question.key === 'batch');

    expect(batch?.validate('3', { batches: '2' })).toBe('there are 2 batches, so use 1 to 2');
    expect(batch?.validate('2', { batches: '2' })).toBe(true);
  });

  it('only offers batches for a from-build deploy of one stack type of services', () => {
    const batches = awsGoDockerQuestions.find((question) => question.key === 'batches');
    const plan = { kind: 'services' as const, appName: 'demo', services: ['a'], stacks: 'api' as const, withDomainAndBootstrap: false };

    expect(batches?.when?.({ plan, mode: 'from-build', answers: {} })).toBe(true);
    expect(batches?.when?.({ plan, mode: 'full', answers: {} })).toBe(false);
    expect(batches?.when?.({ plan: { ...plan, stacks: 'all' }, mode: 'from-build', answers: {} })).toBe(false);
    expect(batches?.when?.({ plan: { kind: 'account', appName: 'demo' }, mode: 'from-build', answers: {} })).toBe(false);
  });
});

describe('awsGoDockerQuestions by mode', () => {
  it('asks build concurrency only when building, and deploy concurrency only when deploying', () => {
    const builds = awsGoDockerQuestions.find((question) => question.key === 'maxConcurrentBuilds');
    const deploys = awsGoDockerQuestions.find((question) => question.key === 'maxConcurrentDeploys');
    const context = { plan: { kind: 'cancelled' as const }, answers: {} };

    expect(builds?.when?.({ ...context, mode: 'build-only' })).toBe(true);
    expect(builds?.when?.({ ...context, mode: 'from-build' })).toBe(false);
    expect(deploys?.when?.({ ...context, mode: 'build-only' })).toBe(false);
    expect(deploys?.when?.({ ...context, mode: 'from-build' })).toBe(true);
    expect(deploys?.when?.({ ...context, mode: 'full' })).toBe(true);
  });
});

describe('awsGoDockerQuestions skipped note', () => {
  it('says why batches were not offered', () => {
    const batches = awsGoDockerQuestions.find((question) => question.key === 'batches');
    const plan = { kind: 'services' as const, appName: 'demo', services: ['a'], stacks: 'all' as const, withDomainAndBootstrap: false };

    expect(batches?.skippedNote?.({ plan, mode: 'full', answers: {} })).toContain('only for deploying a saved build');
    expect(batches?.skippedNote?.({ plan, mode: 'from-build', answers: {} })).toContain('need one stack type');
    expect(batches?.skippedNote?.({ plan: { kind: 'account', appName: 'demo' }, mode: 'full', answers: {} })).toBeUndefined();
  });
});

describe('getAwsGoDockerRunSettings', () => {
  it('reads unlimited deploys as no limit and no batches as batch 1 of 1', () => {
    expect(getAwsGoDockerRunSettings({ maxConcurrentBuilds: '2', maxConcurrentDeploys: 'unlimited' })).toEqual({
      builds: 2,
      deploys: Infinity,
      batches: 1,
      batch: 1,
    });
  });
});
