import { qpqCoreUtils, QpqFunctionRuntimeAdvanced } from '@qpqjs/core';
import { buildTestQpqConfig } from '@qpqjs/testing';

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { getUserDirectoryActionProcessor } from '../../../actionProcessor';
import { QPQWorkOsConfigSettingType } from '../../QPQWorkOsConfigSettingType';
import { defineWorkOsUserDirectories } from './defineWorkOsUserDirectories';
import { getAllWorkOsUserDirectoryConfigs } from './logic';

describe('defineWorkOsUserDirectories', () => {
  it('defines a setting for each directory, holding the secret name and not the key', () => {
    const qpqConfig = buildTestQpqConfig([
      defineWorkOsUserDirectories([
        { userDirectoryName: 'users', clientId: 'client_1' },
        { userDirectoryName: 'staff', clientId: 'client_2' },
      ]),
    ]);

    expect(getAllWorkOsUserDirectoryConfigs(qpqConfig)).toEqual([
      {
        configSettingType: QPQWorkOsConfigSettingType.WorkOsUserDirectory,
        uniqueKey: 'users',
        userDirectoryName: 'users',
        clientId: 'client_1',
        apiKeySecretName: 'workos-users-api-key',
      },
      {
        configSettingType: QPQWorkOsConfigSettingType.WorkOsUserDirectory,
        uniqueKey: 'staff',
        userDirectoryName: 'staff',
        clientId: 'client_2',
        apiKeySecretName: 'workos-staff-api-key',
      },
    ]);
  });

  it('defines the API key secret, owned by the given service', () => {
    const qpqConfig = buildTestQpqConfig([
      defineWorkOsUserDirectories([{ userDirectoryName: 'users', clientId: 'client_1', owner: { module: 'auth' } }]),
    ]);

    const secrets = qpqCoreUtils.getAllSecretConfigs(qpqConfig);

    expect(secrets.map(({ key }) => key)).toEqual(['workos-users-api-key']);
    expect(secrets[0]?.owner?.module).toBe('auth');
  });

  it('registers the overrides at a path that exists', () => {
    const qpqConfig = buildTestQpqConfig([defineWorkOsUserDirectories([{ userDirectoryName: 'users', clientId: 'client_1' }])]);
    const [source] = qpqCoreUtils.getActionProcessorSources(qpqConfig) as QpqFunctionRuntimeAdvanced[];

    expect(source?.functionName).toBe(getUserDirectoryActionProcessor.name);
    expect(existsSync(join(source!.basePath, source!.relativePath, 'index.ts'))).toBe(true);
  });

  it('refuses the same directory twice', () => {
    expect(() =>
      defineWorkOsUserDirectories([
        { userDirectoryName: 'users', clientId: 'client_1' },
        { userDirectoryName: 'users', clientId: 'client_2' },
      ]),
    ).toThrow("user directory 'users'");
  });

  it('refuses two directories with the same client id', () => {
    expect(() =>
      defineWorkOsUserDirectories([
        { userDirectoryName: 'users', clientId: 'client_1' },
        { userDirectoryName: 'staff', clientId: 'client_1' },
      ]),
    ).toThrow("client id 'client_1'");
  });
});
