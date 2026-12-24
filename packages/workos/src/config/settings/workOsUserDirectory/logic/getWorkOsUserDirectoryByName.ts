import { Nullable, QPQConfig } from '@qpqjs/core';

import { WorkOsUserDirectoryQPQConfigSetting } from '../types';
import { getAllWorkOsUserDirectoryConfigs } from './getAllWorkOsUserDirectoryConfigs';

/** A user directory's WorkOS setting, or null when the directory is not on WorkOS. */
export const getWorkOsUserDirectoryByName = (userDirectoryName: string, qpqConfig: QPQConfig): Nullable<WorkOsUserDirectoryQPQConfigSetting> =>
  getAllWorkOsUserDirectoryConfigs(qpqConfig).find((setting) => setting.userDirectoryName === userDirectoryName) ?? null;
