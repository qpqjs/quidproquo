import { Nullable, QPQConfig } from '@qpqjs/core';

import { getWorkOsUserDirectoryByName } from '../../../config/settings/workOsUserDirectory/logic';
import { WorkOsUserDirectoryQPQConfigSetting } from '../../../config/settings/workOsUserDirectory/types';

/** For an action that names its user directory. */
export const findUserDirectoryByName = (
  { userDirectoryName }: { userDirectoryName: string },
  qpqConfig: QPQConfig,
): Nullable<WorkOsUserDirectoryQPQConfigSetting> => getWorkOsUserDirectoryByName(userDirectoryName, qpqConfig);
