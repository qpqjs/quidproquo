import { CrossModuleOwner, QpqFunctionRuntime } from '../../../../types';
import { QPQConfigAdvancedSettings } from '../../../QPQConfig';
import { CustomAuthRuntime, EmailTemplates } from '../../emailTemplates';
import { AuthDirectoryDnsRecord } from './AuthDirectoryDnsRecord';
import { UserDirectoryMfaSettings } from './UserDirectoryMfaSettings';

/**
 * The optional settings for a user directory: sign-up rules, the emails it sends, MFA, token
 * lifetime, and which module owns it. Passed as the last argument to defineUserDirectory.
 */
export type QPQConfigAdvancedUserDirectorySettings = {
  phoneRequired?: boolean;

  selfSignUpEnabled?: boolean;

  emailTemplates?: EmailTemplates;

  // A function that sends the directory's emails itself. When set, every code the directory would
  // have emailed (password reset, email verification, a new account's temporary password) is handed
  // to this function instead, and emailTemplates no longer apply. It receives one
  // UserDirectoryEmailSendEvent, returns nothing, and throws when the send failed.
  emailSender?: QpqFunctionRuntime;

  owner?: CrossModuleOwner<'userDirectoryName'>;

  dnsRecord?: AuthDirectoryDnsRecord;

  customAuthRuntime?: CustomAuthRuntime;

  mfa?: UserDirectoryMfaSettings;

  // Access/ID token (JWT) lifetime in minutes. Shorter = a smaller window in which a
  // revoked session's still-valid access token keeps working (access tokens are stateless
  // and can't be revoked before expiry). Cognito allows 5–1440; omitted → Cognito default
  // (60).
  //
  // Generally web apps should refresh in the few mins so this should be > 5.
  accessTokenValidityMinutes?: number;
} & QPQConfigAdvancedSettings;
