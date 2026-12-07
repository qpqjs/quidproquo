import { QPQConfigSetting } from '@qpqjs/core';

/** One email receiver, as stored in the config. */
export type EmailReceiverQPQWebServerConfigSetting = {
  name: string;
  // The drive raw messages land in, owned by the receiver; apps never name it.
  storageDriveName: string;
  onEmailFunctionName: string;
  /** Lower-cased local parts the receiver takes at the site root; empty when it takes none. */
  rootAddresses: string[];
} & QPQConfigSetting;
