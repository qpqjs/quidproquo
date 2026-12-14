import { CrossModuleOwner, QpqFunctionRuntime } from '../../../../types';
import { QPQConfigSetting } from '../../../QPQConfig';
import { CustomAuthRuntime, EmailTemplates } from '../../emailTemplates';
import { AuthDirectoryDnsRecord } from './AuthDirectoryDnsRecord';
import { UserDirectoryMfaSettings } from './UserDirectoryMfaSettings';

/** Config setting for a user directory: a named pool of users who can sign up and log in. */
export type UserDirectoryQPQConfigSetting = {
  name: string;

  phoneRequired: boolean;

  selfSignUpEnabled: boolean;

  /** See QPQConfigAdvancedUserDirectorySettings.legacyPreferredUsernameEmail. */
  legacyPreferredUsernameEmail: boolean;

  emailTemplates: EmailTemplates;

  emailSender?: QpqFunctionRuntime;

  owner?: CrossModuleOwner;

  dnsRecord?: AuthDirectoryDnsRecord;

  customAuthRuntime?: CustomAuthRuntime;

  mfa: UserDirectoryMfaSettings;

  accessTokenValidityMinutes?: number;
} & QPQConfigSetting;
