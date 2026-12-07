import { defineInlineFunction, defineStorageDrive, QPQConfig } from '@qpqjs/core';

import { EMAIL_RECEIVER_ON_EMAIL_GLOBAL } from '../../../services/emailReceiving/constants/emailReceivingGlobals';
import { getServiceEntryQpqFunctionRuntime } from '../../../services/getServiceEntryQpqFunctionRuntime';
import { QPQWebServerConfigSettingType } from '../../QPQConfig';
import { EmailReceiverOptions, EmailReceiverQPQWebServerConfigSetting } from './types';

/** The drive a receiver's raw messages land in. Framework-owned: the api never names it. */
export const emailReceiverStorageDriveName = (name: string): string => `email-${name}`;

/** The inline function a receiver's onEmail is registered as. */
export const emailReceiverOnEmailFunctionName = (name: string): string => `qpq-email-receiver-${name}`;

// A handled message is deleted by the create handler seconds after it lands; the lifecycle
// rule only sweeps up the ones a failing handler left behind.
const UNHANDLED_RETENTION_DAYS = 1;

/**
 * A root address is a bare local part: the host is the site root, resolved per environment and
 * per root at deploy time. Anything that could change which mail the rule matches is refused.
 */
const normaliseRootAddresses = (name: string, rootAddresses: string[]): string[] => {
  const normalised = rootAddresses.map((address) => address.trim().toLowerCase());

  const invalid = normalised.find((address) => !/^[a-z0-9._-]+$/.test(address));
  if (invalid !== undefined) {
    throw new Error(
      `Email receiver "${name}" has an invalid root address "${invalid}": give the part before the @ only, made of letters, digits, dots, hyphens and underscores`,
    );
  }

  return [...new Set(normalised)];
};

/**
 * Receive mail sent to any address at the app's receiving domain (defineEmailReceivingDomain).
 * Every message runs `onEmail` with an EmailReceivedEvent carrying the parsed message: who it
 * is from, who it was delivered to, subject, bodies, attachments and the provider's SPF/DKIM
 * verdicts. The transport (a drive the
 * provider writes raw messages into, a create handler that parses them) is the receiver's own.
 * A throwing handler loses that message after the platform's retries; catch inside it to do
 * otherwise. The dev server receives too: a local send to any address at a receiving host is
 * delivered into the receiver's drive and runs onEmail the same way.
 *
 * With `rootAddresses` the receiver also takes those named addresses at the site root itself
 * (`support@example.com`), when the app's defineEmailReceivingDomain has `receiveAtRoot`.
 */
export const defineEmailReceiver = (name: string, options: EmailReceiverOptions): QPQConfig => {
  const storageDriveName = emailReceiverStorageDriveName(name);
  const onEmailFunctionName = emailReceiverOnEmailFunctionName(name);

  const receiver: EmailReceiverQPQWebServerConfigSetting = {
    configSettingType: QPQWebServerConfigSettingType.EmailReceiver,
    uniqueKey: `emailReceiver-${name}`,

    name,
    storageDriveName,
    onEmailFunctionName,
    rootAddresses: normaliseRootAddresses(name, options.rootAddresses ?? []),
  };

  return [
    receiver,

    defineInlineFunction(options.onEmail, { functionName: onEmailFunctionName }),

    defineStorageDrive(storageDriveName, {
      lifecycleRules: [{ deleteAfterDays: UNHANDLED_RETENTION_DAYS }],
      onEvent: {
        create: {
          ...getServiceEntryQpqFunctionRuntime('emailReceiving', 'storageDrive', 'onCreate::onCreate'),
          globals: { [EMAIL_RECEIVER_ON_EMAIL_GLOBAL]: onEmailFunctionName },
        },
      },
    }),
  ];
};
