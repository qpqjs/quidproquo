---
title: defineEmailReceiver
description: Run a story for every email sent to the app's receiving domain.
---

# defineEmailReceiver

Receives mail sent to **any address** at the app's [receiving domain](./email-receiving-domain.md) and runs `onEmail` once per message with an `EmailReceivedEvent` whose `message` is the parsed `EmailMessage`: who it is from, who it was delivered to, subject, bodies, attachments and the provider's SPF/DKIM verdicts. Like an `HTTPEvent` for a route, the event is all the handler sees; the transport is the receiver's own.

Dynamic inboxes need no configuration: an address is just a local part, so `<inboxId>@inbox.<domain>` works the moment the receiver exists, and mapping an inbox to a tenant is a row in a key-value store keyed on `message.recipients`.

- **On AWS:** adds one receipt rule, named from the app, environment, module and receiver, to the account's rule set ([defineAccountEmailReceiving](../config-aws/account-email-receiving.md)), matching the receiving host of every root with an S3 action into a drive the receiver owns (`email-<name>`). That drive's create handler parses each raw message with [askEmailParse](../../actions/webserver/email/ask-email-parse.md), runs `onEmail` as an inline function, and deletes the object; a message whose handler threw stays until a one-day lifecycle rule sweeps it. The drive's bucket policy lets exactly that rule write and nothing else. Synth fails if the service declares no [receiving domain](./email-receiving-domain.md).
- **On the dev server:** a local send to an address the receiver takes is written into the receiver's drive and runs `onEmail` the same way. Mail from outside never arrives locally.

The receiver marks each message's content (the raw message, both bodies and every attachment) as sensitive in its own story log, so the log viewer shows who wrote to whom and the subject, never what was said. A handler's log is separate: one that reads the bodies should mark them with `askRedactString` too.

A throwing handler loses that message after the platform's retries. Catch inside the handler to do otherwise.

```typescript
import { defineEmailReceiver } from '@qpqjs/webserver';

export default [
  defineEmailReceiver('support', {
    onEmail: '/entry/email/onSupportEmail::onSupportEmail',
  }),
];
```

The handler:

```typescript
import { AskResponse } from '@qpqjs/core';
import { EmailReceivedEvent, EmailReceivedEventResponse } from '@qpqjs/webserver';

export function* onSupportEmail({ message }: EmailReceivedEvent): AskResponse<EmailReceivedEventResponse> {
  if (message.authentication.dkim !== 'pass') {
    return;
  }

  const [recipient] = message.recipients;
  // resolve the inbox from the recipient, then do the work
}
```

## Receiving at the site root

A receiver can also take named addresses at the site root itself, when the app's receiving domain has [`receiveAtRoot`](./email-receiving-domain.md#receiving-at-the-site-root):

```typescript
defineEmailReceiver('support', {
  onEmail: '/entry/email/onSupportEmail::onSupportEmail',
  rootAddresses: ['support', 'help'],
}),
```

This receiver takes `support@example.com` and `help@example.com` (`support@development.example.com` in development) on every root, as well as everything at the receiving host. Unlike the receiving host, the root is matched address by address: a root address no receiver names is refused. Give the part before the `@` only; case does not matter. Synth fails if a receiver names root addresses and the receiving domain does not receive at the root.

## Signature

```typescript
function defineEmailReceiver(
  name: string,
  options: EmailReceiverOptions,
): QPQConfig;
```

Returns the receiver setting, the inline function registration for `onEmail`, and the receiver's drive, as one config fragment.

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `name` | `string` | The receiver's name; part of the rule, drive and function names. |
| `options.rootAddresses` | `string[]` | Optional. Local parts the receiver also takes at the site root. Needs `receiveAtRoot` on the receiving domain. |
| `options.onEmail` | `QpqFunctionRuntime` | The story run per message, with an `EmailReceivedEvent` (`{ message: EmailMessage }`) as its only argument. |

## Related

- [askEmailParse](../../actions/webserver/email/ask-email-parse.md) — the `EmailMessage` shape, and parsing a raw message obtained some other way.
- [defineEmailReceivingDomain](./email-receiving-domain.md) — the domain mail is received on (bootstrap and service).
- [defineAccountEmailReceiving](../config-aws/account-email-receiving.md) — the account rule set (account).
- [defineMailboxes](../features/mailboxes.md): stored mailboxes built on receivers.
