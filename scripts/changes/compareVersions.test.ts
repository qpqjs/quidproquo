import { describe, expect, it } from 'vitest';

import { compareVersions } from './compareVersions';

describe('compareVersions', () => {
  it('orders by major, then minor, then patch, as numbers', () => {
    expect(compareVersions('0.9.0', '0.10.0')).toBeLessThan(0);
    expect(compareVersions('0.10.0', '0.9.9')).toBeGreaterThan(0);
    expect(compareVersions('1.0.0', '0.200.1')).toBeGreaterThan(0);
    expect(compareVersions('1.2.3', '1.2.10')).toBeLessThan(0);
    expect(compareVersions('2.0.0', '2.0.0')).toBe(0);
  });

  it('sorts a list oldest first', () => {
    expect(['0.10.0', '1.0.0', '0.9.1', '0.0.624'].sort(compareVersions)).toEqual(['0.0.624', '0.9.1', '0.10.0', '1.0.0']);
  });
});
