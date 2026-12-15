import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCommandWizard } from './commandWizard';
import { assertNoPositionalArgs, isFullDeploy, resolveDeployPlan } from './deployPrompts';

vi.mock('./discovery', () => ({ getServiceNames: () => ['shell', 'admin'] }));

/** Runs resolveDeployPlan headless (no questions) and returns the plan with the flags it recorded. */
const resolveHeadless = async (argv: string[]) => {
  const wizard = createCommandWizard('go');
  const plan = await resolveDeployPlan('demo', argv, wizard);
  return { plan, args: wizard.getLine().args };
};

describe('resolveDeployPlan (headless)', () => {
  const tty = { stdin: process.stdin.isTTY, stdout: process.stdout.isTTY };

  beforeEach(() => {
    process.stdin.isTTY = false as true;
    process.stdout.isTTY = false as true;
  });
  afterEach(() => {
    process.stdin.isTTY = tty.stdin as true;
    process.stdout.isTTY = tty.stdout as true;
  });

  it('makes all services with all stacks a full deploy: every service, with the domain and bootstrap stacks first', async () => {
    const { plan, args } = await resolveHeadless(['--services', 'all', '--stacks', 'all']);

    expect(plan).toEqual({ kind: 'services', appName: 'demo', services: ['shell', 'admin'], stacks: 'all', withDomainAndBootstrap: true });
    expect(args).toEqual([
      { flag: '--services', value: 'all' },
      { flag: '--stacks', value: 'all' },
    ]);
  });

  it('uses all stacks when --stacks is left out, and records it', async () => {
    const { plan, args } = await resolveHeadless(['--services', 'all']);

    expect(plan).toMatchObject({ stacks: 'all', withDomainAndBootstrap: true });
    expect(args).toContainEqual({ flag: '--stacks', value: 'all' });
  });

  it('leaves the domain and bootstrap stacks out when one stack is picked', async () => {
    expect((await resolveHeadless(['--services', 'all', '--stacks', 'api'])).plan).toMatchObject({ withDomainAndBootstrap: false });
  });

  it('leaves them out when the services are named, even if that is all of them', async () => {
    expect((await resolveHeadless(['--services=shell,admin', '--stacks=all'])).plan).toMatchObject({
      services: ['shell', 'admin'],
      withDomainAndBootstrap: false,
    });
  });

  it('keeps account, domain and bootstrap as deploys of their own, with no --stacks', async () => {
    expect((await resolveHeadless(['--services', 'account'])).plan).toEqual({ kind: 'account', appName: 'demo' });
    expect((await resolveHeadless(['--services', 'domain'])).plan).toEqual({ kind: 'bootstrap', appName: 'demo', includeDomain: true });

    const bootstrap = await resolveHeadless(['--services', 'bootstrap']);
    expect(bootstrap.plan).toEqual({ kind: 'bootstrap', appName: 'demo', includeDomain: false });
    expect(bootstrap.args).toEqual([{ flag: '--services', value: 'bootstrap' }]);
  });

  it('refuses an unknown service or stack', async () => {
    await expect(resolveHeadless(['--services', 'nope'])).rejects.toThrow('Unknown service(s): nope');
    await expect(resolveHeadless(['--services', 'all', '--stacks', 'nope'])).rejects.toThrow("Unknown stacks 'nope'");
  });

  it('takes all services and all stacks without asking for a build-only run, and records them', async () => {
    const wizard = createCommandWizard('go:docker');
    const plan = await resolveDeployPlan('demo', [], wizard, { useAllWithoutAsking: true });

    expect(plan).toMatchObject({ kind: 'services', services: ['shell', 'admin'], stacks: 'all' });
    expect(wizard.getLine().args).toEqual([
      { flag: '--services', value: 'all' },
      { flag: '--stacks', value: 'all' },
    ]);
  });

  it('fails without --services instead of asking', async () => {
    await expect(resolveHeadless([])).rejects.toThrow('Missing --services');
  });
});

describe('assertNoPositionalArgs', () => {
  it('refuses the old positional form and names the flags to use', () => {
    expect(() => assertNoPositionalArgs('go', ['all', 'all', '--app', 'demo'], ['--app'])).toThrow(/takes no positional arguments \(got: all all\).*--services/);
  });

  it('does not mistake a flag value for a positional', () => {
    expect(() => assertNoPositionalArgs('go', ['--app', 'demo', '--services', 'all'], ['--app', '--services'])).not.toThrow();
  });
});

describe('isFullDeploy', () => {
  it('needs both every service and every stack', () => {
    expect(isFullDeploy(true, 'all')).toBe(true);
    expect(isFullDeploy(true, 'inf')).toBe(false);
    expect(isFullDeploy(false, 'all')).toBe(false);
  });
});
