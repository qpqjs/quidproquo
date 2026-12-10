import { describe, expect, it } from 'vitest';

import { formatGithubOutput } from './formatGithubOutput';

describe('formatGithubOutput', () => {
  it('writes one name=value line per value', () => {
    expect(formatGithubOutput({ region: 'eu-west-1', 'account-id': '123456789012' })).toBe('region=eu-west-1\naccount-id=123456789012\n');
  });

  it('writes nothing for no values', () => {
    expect(formatGithubOutput({})).toBe('');
  });

  it('refuses a value with a line break', () => {
    expect(() => formatGithubOutput({ region: 'eu-west-1\nother=1' })).toThrow('line break');
  });
});
