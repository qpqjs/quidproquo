import { CrossModuleOwner, QPQConfigAdvancedSettings } from '@qpqjs/core';

/** One user directory handed to WorkOS. */
export type QPQConfigAdvancedWorkOsUserDirectorySettings = QPQConfigAdvancedSettings & {
  /** The name the directory was given in defineUserDirectory. */
  userDirectoryName: string;

  /** The WorkOS application's client id (`client_...`). Public, so it is fine in config. */
  clientId: string;

  /** The service that owns the API key secret, when it is not this one. */
  owner?: CrossModuleOwner<'secretName'>;
};
