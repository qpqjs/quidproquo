import { QPQConfigAdvancedSettings, QPQConfigSetting } from '@qpqjs/core';

import { QPQWebServerConfigSettingType } from '../QPQConfig';

export type QPQConfigAdvancedStorageDriveCorsSettings = {
  /**
   * Whether `allowedOrigins` is added to this service's own origins (the default) or replaces them.
   * Set `false` when only the listed origins may reach the drive.
   */
  includeServiceOrigins?: boolean;
} & QPQConfigAdvancedSettings;

export type StorageDriveCorsSettingsQPQWebServerConfigSetting = {
  storageDriveName: string;

  /**
   * Browser origins allowed to read/write this drive's objects via cross-origin
   * `fetch`/`XHR` (e.g. presigned uploads/downloads), on top of this service's own
   * domain unless `includeServiceOrigins` is false. Pass `['*']` to allow any origin.
   * When no CORS setting is declared for a drive, its CORS is this service's own domain.
   */
  allowedOrigins: string[];

  /** When true (the default), `allowedOrigins` is added to this service's own origins rather than replacing them. */
  includeServiceOrigins: boolean;
  deprecated: boolean;
} & QPQConfigSetting;

/**
 * Web-layer CORS policy for a (core) storage drive, keyed by the drive's name.
 * CORS only matters when a browser talks to the bucket, so it lives here in the
 * webserver config rather than on the core `defineStorageDrive`.
 */
export const defineStorageDriveCorsSettings = (
  storageDriveName: string,
  allowedOrigins: string[],
  options?: QPQConfigAdvancedStorageDriveCorsSettings,
): StorageDriveCorsSettingsQPQWebServerConfigSetting => ({
  configSettingType: QPQWebServerConfigSettingType.StorageDriveCorsSettings,
  uniqueKey: storageDriveName,

  storageDriveName,

  allowedOrigins,
  includeServiceOrigins: options?.includeServiceOrigins ?? true,
  deprecated: options?.deprecated ?? false,
});
