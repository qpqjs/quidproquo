import { QPQConfigSetting } from '@qpqjs/core';

/** Says that a user directory's logins and users live in WorkOS. */
export type WorkOsUserDirectoryQPQConfigSetting = QPQConfigSetting & {
  userDirectoryName: string;

  clientId: string;

  /** The secret holding the WorkOS API key. Only the name, never the key. */
  apiKeySecretName: string;
};
