import { QPQConfigAdvancedSettings, QPQConfigSetting } from '@qpqjs/core';

import { QPQWebServerConfigSettingType } from '../QPQConfig';
import { WebDomainOptions } from './webEntry';

/** Options for {@link defineStorageDriveCdn}. */
export type QPQConfigAdvancedStorageDriveCdnSettings = {
  /** The host the drive's links are served on, as for a web entry. */
  domain: WebDomainOptions;
} & QPQConfigAdvancedSettings;

/** A storage drive served through a private CDN that only answers signed links. See {@link defineStorageDriveCdn}. */
export type StorageDriveCdnQPQWebServerConfigSetting = {
  storageDriveName: string;
  domain: WebDomainOptions;
  deprecated: boolean;
} & QPQConfigSetting;

/**
 * Serves a (core) storage drive through a private CDN on its own host, keyed by the drive's name. The CDN answers
 * nothing without a valid signed link, and the drive's temporary link actions (`askFileGenerateTemporarySecureUrl`,
 * `askFileGenerateTemporaryUploadSecureUrl`) then hand out links to that host instead of to the drive's storage, so a
 * browser only ever talks to the app's own domain. The host must be on the app's CDN certificate.
 */
export const defineStorageDriveCdn = (
  storageDriveName: string,
  options: QPQConfigAdvancedStorageDriveCdnSettings,
): StorageDriveCdnQPQWebServerConfigSetting => ({
  configSettingType: QPQWebServerConfigSettingType.StorageDriveCdn,
  uniqueKey: storageDriveName,

  storageDriveName,
  domain: options.domain,
  deprecated: options.deprecated ?? false,
});
