---
title: defineEmailReceivingDomain
description: The app's inbound email domain, verified with the mail provider and MX-routed to it.
---

# defineEmailReceivingDomain

Declares the app's **receiving domain**: `<subdomain>.<env>.<root>` on every root, resolved like every other host through the app's [domain resolver](../../domains.md) (`inbox.development.example.com` with the default shape). Every [`defineEmailReceiver`](./email-receiver.md) in the app receives at this domain, at any local part.

Like [`defineDns`](./dns.md), it is declared in two places: in the bootstrap config, whose stack owns the zone and so creates the records, and in every service that declares a receiver, which resolves its rule's recipients from it. Put it next to `defineDns` in the app's shared service define.

- **On AWS:** per root, creates an SES `EmailIdentity` for the receiving host (its DKIM CNAMEs land in the host's zone) and an MX record on it pointing at `inbound-smtp.<region>.amazonaws.com`. SES email receiving is only offered in some regions; the deploy region must be one of them. The identity also lets the app send to its own inboxes while the SES account is in sandbox.

```typescript
// bootstrap.qpq.ts, and the shared service define
import { defineDns, defineEmailReceivingDomain } from '@qpqjs/webserver';

export default [
  defineDns('example.com'),
  defineEmailReceivingDomain('inbox'),
];
```

## Receiving at the site root

By default nothing is received at the site root itself (`someone@example.com`), only at the receiving host. Pass `receiveAtRoot` to route the root's mail to the mail provider as well:

```typescript
defineEmailReceivingDomain('inbox', { receiveAtRoot: true }),
```

A receiver then takes the root addresses it names with its [`rootAddresses`](./email-receiver.md#receiving-at-the-site-root). Read this before switching it on:

- **All mail for the root goes to the mail provider.** The root's MX record is pointed at it, so any other mail service on that host stops receiving. A root address no receiver names is refused.
- **The root must already be a sending identity.** The site root is the identity a [`defineEmailSender`](./email-sender.md) verifies, and an identity can be created only once, so this setting does not create it. One service in the app must declare an email sender.
- **The root follows the environment**, like every host: `development.example.com` in development, `example.com` in production.
- **The bootstrap stack must be deployed again.** The root's MX record belongs to bootstrap, which a service deploy does not touch. Deploy bootstrap in each environment after switching this on, before the services that name root addresses; until then mail to the root has nowhere to go.

- **On AWS:** adds an MX record on the site root of every root pointing at `inbound-smtp.<region>.amazonaws.com`. No identity or DKIM record is added for the root.

## Signature

```typescript
function defineEmailReceivingDomain(
  subdomain?: string,
  options?: EmailReceivingDomainOptions,
): EmailReceivingDomainQPQWebServerConfigSetting;
```

## Parameters

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `subdomain` | `string` | `'inbox'` | The subdomain under the site root that receives mail. |
| `options.receiveAtRoot` | `boolean` | `false` | Also route the site root's own mail to the mail provider, for receivers with `rootAddresses`. |

## Related

- [defineAccountEmailReceiving](../config-aws/account-email-receiving.md) — the account rule set the app's rules go into.
- [defineEmailReceiver](./email-receiver.md) — where received mail lands.
