import { describe, expect, it, vi } from 'vitest';

import { buildDeployPlanFromArgs, isFullDeploy } from './deployPrompts';

vi.mock('./discovery', () => ({ getServiceNames: () => ['shell', 'admin'] }));

describe('buildDeployPlanFromArgs', () => {
  it('returns null with no positional args, so the caller asks instead', () => {
    expect(buildDeployPlanFromArgs('demo', ['--app', 'demo'])).toBeNull();
  });

  it('makes `all all` a full deploy: every service, with the domain and bootstrap stacks first', () => {
    expect(buildDeployPlanFromArgs('demo', ['all', 'all', '--app', 'demo'])).toEqual({
      kind: 'services',
      appName: 'demo',
      services: ['shell', 'admin'],
      stacks: 'all',
      withDomainAndBootstrap: true,
    });
  });

  it('treats a bare `all` as `all all`', () => {
    expect(buildDeployPlanFromArgs('demo', ['all'])).toMatchObject({ stacks: 'all', withDomainAndBootstrap: true });
  });

  it('leaves the domain and bootstrap stacks out when one stack is picked', () => {
    expect(buildDeployPlanFromArgs('demo', ['all', 'api'])).toMatchObject({ services: ['shell', 'admin'], withDomainAndBootstrap: false });
  });

  it('leaves them out when the services are named, even if that is all of them', () => {
    expect(buildDeployPlanFromArgs('demo', ['shell,admin', 'all'])).toMatchObject({
      services: ['shell', 'admin'],
      withDomainAndBootstrap: false,
    });
  });

  it('never puts the account stack in a services deploy: it has a plan of its own', () => {
    expect(buildDeployPlanFromArgs('demo', ['account'])).toEqual({ kind: 'account', appName: 'demo' });
  });

  it('keeps domain and bootstrap as deploys of their own', () => {
    expect(buildDeployPlanFromArgs('demo', ['domain'])).toEqual({ kind: 'bootstrap', appName: 'demo', includeDomain: true });
    expect(buildDeployPlanFromArgs('demo', ['bootstrap'])).toEqual({ kind: 'bootstrap', appName: 'demo', includeDomain: false });
  });

  it('refuses an unknown service or stack', () => {
    expect(() => buildDeployPlanFromArgs('demo', ['nope'])).toThrow('Unknown service(s): nope');
    expect(() => buildDeployPlanFromArgs('demo', ['all', 'nope'])).toThrow("Unknown stacks 'nope'");
  });
});

describe('isFullDeploy', () => {
  it('needs both every service and every stack', () => {
    expect(isFullDeploy(true, 'all')).toBe(true);
    expect(isFullDeploy(true, 'inf')).toBe(false);
    expect(isFullDeploy(false, 'all')).toBe(false);
  });
});
