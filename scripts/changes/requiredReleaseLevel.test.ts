import { describe, expect, it } from 'vitest';

import { Change } from './Change';
import { ChangeImpact } from './ChangeImpact';
import { ReleaseLevel } from './ReleaseLevel';
import { isReleaseLevelEnough, requiredReleaseLevel } from './requiredReleaseLevel';

const change = (impact: ChangeImpact): Change => ({
  id: `a-${impact}-change`,
  title: 'A change',
  impact,
  packages: ['@qpqjs/core'],
  description: 'It changed.',
});

describe('requiredReleaseLevel', () => {
  it('is a patch when there is nothing unreleased, or nothing that breaks', () => {
    expect(requiredReleaseLevel([], '0.12.0')).toBe(ReleaseLevel.Patch);
    expect(requiredReleaseLevel([change(ChangeImpact.None), change(ChangeImpact.None)], '1.4.2')).toBe(ReleaseLevel.Patch);
  });

  it('is a minor when any change is api', () => {
    expect(requiredReleaseLevel([change(ChangeImpact.None), change(ChangeImpact.Api)], '0.12.0')).toBe(ReleaseLevel.Minor);
    expect(requiredReleaseLevel([change(ChangeImpact.Api)], '2.0.0')).toBe(ReleaseLevel.Minor);
  });

  it('is a major when any change is data, from version 1 on', () => {
    expect(requiredReleaseLevel([change(ChangeImpact.Api), change(ChangeImpact.Data)], '1.0.0')).toBe(ReleaseLevel.Major);
    expect(requiredReleaseLevel([change(ChangeImpact.Data)], '12.3.4')).toBe(ReleaseLevel.Major);
  });

  it('lets a data change out as a minor while the version is 0.x', () => {
    expect(requiredReleaseLevel([change(ChangeImpact.Data)], '0.12.0')).toBe(ReleaseLevel.Minor);
  });
});

describe('isReleaseLevelEnough', () => {
  it('accepts the required level and anything above it, and nothing below', () => {
    expect(isReleaseLevelEnough(ReleaseLevel.Patch, ReleaseLevel.Patch)).toBe(true);
    expect(isReleaseLevelEnough(ReleaseLevel.Major, ReleaseLevel.Patch)).toBe(true);
    expect(isReleaseLevelEnough(ReleaseLevel.Minor, ReleaseLevel.Minor)).toBe(true);
    expect(isReleaseLevelEnough(ReleaseLevel.Patch, ReleaseLevel.Minor)).toBe(false);
    expect(isReleaseLevelEnough(ReleaseLevel.Minor, ReleaseLevel.Major)).toBe(false);
    expect(isReleaseLevelEnough(ReleaseLevel.Major, ReleaseLevel.Major)).toBe(true);
  });
});
