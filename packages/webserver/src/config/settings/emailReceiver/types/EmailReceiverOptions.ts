import { QpqFunctionRuntime } from '@qpqjs/core';

/** What a defineEmailReceiver is given. */
export type EmailReceiverOptions = {
  // Runs once per received message with an EmailReceivedEvent.
  onEmail: QpqFunctionRuntime;

  /**
   * Local parts this receiver also takes at the site root: `['support']` receives
   * `support@development.example.com` (`support@example.com` in production) on every root.
   * Needs `receiveAtRoot` on the app's defineEmailReceivingDomain. Matched exactly and without
   * regard to case; a root address no receiver names is refused by the mail provider.
   */
  rootAddresses?: string[];
};
