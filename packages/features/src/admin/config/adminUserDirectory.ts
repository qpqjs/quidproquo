import { defineUserDirectory, QPQConfig, QPQConfigAdvancedUserDirectorySettings } from '@qpqjs/core';

import { ADMIN_USER_DIRECTORY_NAME } from '../constants';

type QPQConfigAdvancedAdminUserDirectorySettings = Required<Pick<QPQConfigAdvancedUserDirectorySettings, 'owner'>>;

/**
 * Defines the user directory that admin users sign in to.
 * @param options Optional settings: the service that owns the directory.
 * @returns The config for the admin user directory.
 */
export const defineAdminUserDirectory = (options?: QPQConfigAdvancedAdminUserDirectorySettings): QPQConfig => {
  // The admin directory always uses the verified email change, never the legacy lookup. A pool
  // deployed before this setting gets a new, empty pool on the next deploy, so its admin users are
  // created again.
  const configs = [defineUserDirectory(ADMIN_USER_DIRECTORY_NAME, { ...options, legacyPreferredUsernameEmail: false })];

  return configs;
};
