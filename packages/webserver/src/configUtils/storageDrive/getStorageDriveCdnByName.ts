import { Nullable, QPQConfig, qpqCoreUtils } from '@qpqjs/core';

import { QPQWebServerConfigSettingType } from '../../config/QPQConfig';
import { StorageDriveCdnQPQWebServerConfigSetting } from '../../config/settings/storageDriveCdn';

/** Every `defineStorageDriveCdn` entry in the config. */
export const getStorageDriveCdnConfigs = (qpqConfig: QPQConfig): StorageDriveCdnQPQWebServerConfigSetting[] =>
  qpqCoreUtils.getConfigSettings<StorageDriveCdnQPQWebServerConfigSetting>(qpqConfig, QPQWebServerConfigSettingType.StorageDriveCdn);

/** The `defineStorageDriveCdn` entry for a drive, null when its links come straight from its storage. */
export const getStorageDriveCdnByName = (qpqConfig: QPQConfig, storageDriveName: string): Nullable<StorageDriveCdnQPQWebServerConfigSetting> =>
  getStorageDriveCdnConfigs(qpqConfig).find((setting) => setting.storageDriveName === storageDriveName) ?? null;
