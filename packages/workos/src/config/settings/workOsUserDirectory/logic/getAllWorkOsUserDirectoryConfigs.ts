import { QPQConfig, qpqCoreUtils } from '@qpqjs/core';

import { QPQWorkOsConfigSettingType } from '../../../QPQWorkOsConfigSettingType';
import { WorkOsUserDirectoryQPQConfigSetting } from '../types';

/** Every user directory in the config that WorkOS looks after. */
export const getAllWorkOsUserDirectoryConfigs = (qpqConfig: QPQConfig): WorkOsUserDirectoryQPQConfigSetting[] =>
  qpqCoreUtils.getConfigSettings<WorkOsUserDirectoryQPQConfigSetting>(qpqConfig, QPQWorkOsConfigSettingType.WorkOsUserDirectory);
