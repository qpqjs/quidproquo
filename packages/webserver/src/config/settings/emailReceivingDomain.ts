import { QPQConfigSetting } from '@qpqjs/core';

import { QPQWebServerConfigSettingType } from '../QPQConfig';

/** The optional extras of defineEmailReceivingDomain. */
export type EmailReceivingDomainOptions = {
  /**
   * Also route mail for the site root itself (`development.example.com`, or `example.com` in
   * production) to the mail provider, so a receiver can take named addresses there with its
   * `rootAddresses`. Off by default: switching it on points the root's MX record at the mail
   * provider, so every message for the root goes there and nowhere else.
   */
  receiveAtRoot?: boolean;
};

/** The receiving domain setting, as stored in the config. */
export type EmailReceivingDomainQPQWebServerConfigSetting = {
  subdomain: string;
  /** True when the site root is MX-routed to the mail provider as well as the receiving host. */
  receiveAtRoot: boolean;
} & QPQConfigSetting;

/**
 * The app's receiving domain, one per root: `<subdomain>.<env>.<root>` resolved like every other
 * host. Declared in the bootstrap config, whose stack verifies the domain with the mail provider
 * and points its MX record at it, and again by every service that declares a defineEmailReceiver,
 * which resolves its recipients from it (the same way defineDns is declared in both).
 *
 * With `receiveAtRoot`, the site root's MX record points at the mail provider too. The root is
 * not verified here: it is the sending identity a defineEmailSender owns, so an app receiving at
 * its root must have a service that declares one.
 */
export const defineEmailReceivingDomain = (
  subdomain: string = 'inbox',
  options?: EmailReceivingDomainOptions,
): EmailReceivingDomainQPQWebServerConfigSetting => ({
  configSettingType: QPQWebServerConfigSettingType.EmailReceivingDomain,
  uniqueKey: 'emailReceivingDomain',

  subdomain,
  receiveAtRoot: options?.receiveAtRoot ?? false,
});
