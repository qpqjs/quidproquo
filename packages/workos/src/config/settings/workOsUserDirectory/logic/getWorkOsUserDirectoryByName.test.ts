import { buildTestQpqConfig } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { defineWorkOsUserDirectories } from '../defineWorkOsUserDirectories';
import { getWorkOsUserDirectoryByName } from './getWorkOsUserDirectoryByName';

const qpqConfig = buildTestQpqConfig([
  defineWorkOsUserDirectories([
    { userDirectoryName: 'users', clientId: 'client_1' },
    { userDirectoryName: 'staff', clientId: 'client_2' },
  ]),
]);

describe('getWorkOsUserDirectoryByName', () => {
  it('finds the setting for a directory on WorkOS', () => {
    expect(getWorkOsUserDirectoryByName('staff', qpqConfig)?.clientId).toBe('client_2');
  });

  it('returns null for a directory that is not on WorkOS', () => {
    expect(getWorkOsUserDirectoryByName('admin', qpqConfig)).toBeNull();
  });
});
