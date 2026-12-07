import { defineEmailReceiver, defineEmailSender, QPQConfig } from 'quidproquo';

import { SMOKE_EMAIL_RECEIVER } from '../constants/SMOKE_EMAIL_RECEIVER';
import { SMOKE_EMAIL_ROOT_ADDRESS } from '../constants/SMOKE_EMAIL_ROOT_ADDRESS';

/**
 * The test sends to its own receiving domain, the receiver hands the parsed
 * message to onSmokeEmailReceived, which writes a marker into the probe store,
 * and the test polls for it. The sender is what lets the test send; the
 * receiving domain is a verified identity, so the SES sandbox allows it.
 * The receiver also takes one address at the site root, for the root test; the
 * root is the sender's own verified identity.
 */
export const defineEmailReceiveSmoke = (): QPQConfig => [
  defineEmailSender(),
  defineEmailReceiver(SMOKE_EMAIL_RECEIVER, {
    rootAddresses: [SMOKE_EMAIL_ROOT_ADDRESS],
    onEmail: {
      basePath: __dirname,
      relativePath: '../entry/email/onSmokeEmailReceived',
      functionName: 'onSmokeEmailReceived',
    },
  }),
];
