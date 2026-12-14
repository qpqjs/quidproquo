import { CrossModuleOwner, QpqFunctionRuntime } from '../../../../types';
import { QPQConfigAdvancedSettings } from '../../../QPQConfig';
import { CustomAuthRuntime, EmailTemplates } from '../../emailTemplates';
import { AuthDirectoryDnsRecord } from './AuthDirectoryDnsRecord';
import { UserDirectoryMfaSettings } from './UserDirectoryMfaSettings';

/**
 * The settings for a user directory (only legacyPreferredUsernameEmail is required): sign-up rules, the emails it sends, MFA, token
 * lifetime, and which module owns it. Passed as the last argument to defineUserDirectory.
 */
export type QPQConfigAdvancedUserDirectorySettings = {
  /**
   * Whether the directory keeps the old way of changing a user's email, kept only for directories
   * deployed before this setting existed. Required, so every app states it.
   *
   * `true`: the pool is set up as before (sign-in name fixed at creation), and every user call first
   * looks the given name up in `preferred_username`, so a changed email lives there.
   *
   * `false`: the pool signs users in with their email, and a changed email only replaces the old one
   * once the user has verified it. No `preferred_username` lookup.
   *
   * Cognito fixes the sign-in setup when a pool is created, so switching a deployed directory from
   * `true` to `false` deploys a new, empty pool in place of the old one: every user must be created
   * again. The old pool is kept or deleted by the data store removal policy.
   *
   * TODO: remove for version 1 of quidproquo, leaving the `false` behaviour.
   */
  legacyPreferredUsernameEmail: boolean;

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
