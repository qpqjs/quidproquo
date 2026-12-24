import { defineActionProcessors, defineSecret, QPQConfig, QpqFunctionRuntimeAdvanced } from '@qpqjs/core';

import { QPQWorkOsConfigSettingType } from '../../QPQWorkOsConfigSettingType';
import { getWorkOsApiKeySecretName } from './logic/getWorkOsApiKeySecretName';
import { QPQConfigAdvancedWorkOsUserDirectorySettings, WorkOsUserDirectoryQPQConfigSetting } from './types';

/** Found at runtime from this file's compiled location, so a deployed bundle can load it by name. */
const userDirectoryActionProcessorRuntime: QpqFunctionRuntimeAdvanced = {
  basePath: __dirname,
  relativePath: '../../../actionProcessor/userDirectoryOverride',
  functionName: 'getUserDirectoryActionProcessor',
};

/** Throws when two entries share a value that has to be unique to one user directory. */
const assertUnique = (label: string, values: string[]): void => {
  const duplicate = values.find((value, index) => values.indexOf(value) !== index);

  if (duplicate !== undefined) {
    throw new Error(`defineWorkOsUserDirectories lists the ${label} '${duplicate}' more than once.`);
  }
};

/** The setting and the API key secret for one user directory. */
const buildWorkOsUserDirectory = ({ userDirectoryName, clientId, owner }: QPQConfigAdvancedWorkOsUserDirectorySettings): QPQConfig => {
  const apiKeySecretName = getWorkOsApiKeySecretName(userDirectoryName);

  const setting: WorkOsUserDirectoryQPQConfigSetting = {
    configSettingType: QPQWorkOsConfigSettingType.WorkOsUserDirectory,
    uniqueKey: userDirectoryName,

    userDirectoryName,
    clientId,
    apiKeySecretName,
  };

  return [setting, defineSecret(apiKeySecretName, { owner })];
};

/**
 * Lists the user directories that WorkOS looks after. Each gets a `workos-<userDirectoryName>-api-key`
 * secret for its API key. Two directories may not share a client id, or a token for one would be
 * accepted by the other. Directories that are not listed keep the provider they had.
 */
export const defineWorkOsUserDirectories = (userDirectories: QPQConfigAdvancedWorkOsUserDirectorySettings[]): QPQConfig => {
  assertUnique(
    'user directory',
    userDirectories.map(({ userDirectoryName }) => userDirectoryName),
  );
  assertUnique(
    'client id',
    userDirectories.map(({ clientId }) => clientId),
  );

  return [userDirectories.map(buildWorkOsUserDirectory), defineActionProcessors(userDirectoryActionProcessorRuntime)];
};
