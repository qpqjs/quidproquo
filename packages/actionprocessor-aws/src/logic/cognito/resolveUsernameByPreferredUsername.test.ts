import { defineUserDirectory } from '@qpqjs/core';
import { buildTestQpqConfig } from '@qpqjs/testing';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resolveUsernameByPreferredUsername } from './resolveUsernameByPreferredUsername';

const send = vi.fn();

vi.mock('../createAwsClient', () => ({
  createAwsClient: () => ({ send }),
}));

const configWith = (legacyPreferredUsernameEmail: boolean) => buildTestQpqConfig([defineUserDirectory('users', { legacyPreferredUsernameEmail })]);

describe('resolveUsernameByPreferredUsername', () => {
  beforeEach(() => {
    send.mockReset();
    send.mockResolvedValue({ Users: [{ Username: 'real-user' }] });
  });

  it('looks the name up in preferred_username for a legacy directory', async () => {
    const username = await resolveUsernameByPreferredUsername(configWith(true), 'users', 'pool-1', 'eu-west-1', 'new@example.com');

    expect(username).toBe('real-user');
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].input).toEqual({ UserPoolId: 'pool-1', Limit: 1, Filter: 'preferred_username = "new@example.com"' });
  });

  it('returns the name untouched and calls Cognito not at all for a directory off the legacy setup', async () => {
    const username = await resolveUsernameByPreferredUsername(configWith(false), 'users', 'pool-1', 'eu-west-1', 'new@example.com');

    expect(username).toBe('new@example.com');
    expect(send).not.toHaveBeenCalled();
  });
});
