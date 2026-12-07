---
title: defineMailboxes
description: Stored mailboxes at the site root, read through routes behind a login.
---

# defineMailboxes

Declares **stored mailboxes**: each one receives mail at the addresses it names on the site root (`support@example.com`) and keeps every message, to be read later through routes behind a login. Nothing is forwarded and no handler is written; this is a shared inbox the app owns.

Each mailbox is a [defineEmailReceiver](../webserver/email-receiver.md) with `rootAddresses`, so the app's [receiving domain](../webserver/email-receiving-domain.md) must have `receiveAtRoot`. A mailbox keeps only mail delivered to one of its own addresses: a receiver is also handed mail for any address at the receiving domain, and a mailbox drops that without storing it. Declare every mailbox of a service in one call: they share one index store and one drive.

```typescript
import { defineMailboxes } from '@qpqjs/features';

export default [
  defineMailboxes(
    [
      { name: 'support', rootAddresses: ['support', 'help'] },
      { name: 'sales', rootAddresses: ['sales'] },
    ],
    {
      routeAuthSettings: { userDirectoryName: 'staff' },
      retentionDays: 365,
    },
  ),
];
```

## What it declares

- A key-value store, `qpq-mailbox-messages`: one row per message with who it is from, who it was delivered to, the subject, the provider's SPF/DKIM/DMARC verdicts, the attachment list and a read flag. No body is kept in it.
- A storage drive, `qpq-mailbox`, readable only by the owning service: the text and HTML bodies and the attachments.
- One email receiver per mailbox, `mailbox-<name>`.
- The routes below.

## Routes

All under `basePath` (default `/mailbox`), versioned like [defineVersionedRoute](./versioned-route.md), and all behind `routeAuthSettings`.

| Route | Does |
| --- | --- |
| `GET /v1/mailbox` | Lists the declared mailboxes. |
| `GET /v1/mailbox/{mailbox}/messages` | One page of messages, newest first. `?nextPageKey=` continues. |
| `GET /v1/mailbox/{mailbox}/messages/{id}` | One message with its text and HTML bodies. |
| `POST /v1/mailbox/{mailbox}/messages/{id}/read` | Marks it read or unread. Body `{ "read": true }`. |
| `DELETE /v1/mailbox/{mailbox}/messages/{id}` | Deletes the message, its bodies and its attachments for good. |
| `GET /v1/mailbox/{mailbox}/messages/{id}/attachments/{index}` | A download link for one attachment, as `{ "url" }`, valid for one minute. |

## Admin console

The admin console shows a Mailboxes tab when the admin service declares mailboxes. The tab calls `/v1/mailbox`, so leave `basePath` and `version` at their defaults there.

## Security

Mail is personal data written by strangers. The feature is built around that, and a few things are left to the app.

- **Who can read.** Any signed-in user of the `routeAuthSettings` user directory can read every mailbox. There is no finer permission, so use a directory whose every user may.
- **"From" is a claim.** `from` is whatever the sender typed. The `authentication` verdicts are the only evidence of who sent a message; show them beside it.
- **HTML bodies.** Rendering a stranger's HTML in a signed-in page is a script injection risk. Show the text body; render HTML only where scripts and remote content cannot run (a sandboxed frame with a strict content security policy).
- **Attachments** are stored by position with a neutral content type, whatever name and type the sender claimed, and are only ever downloaded.
- **Logs.** The stories that handle a body mark it with `askRedactString`, and the receiver marks the raw message, so the log viewer shows who wrote and the subject but never the content. The raw story log still holds it for as long as logs are kept, and deleting a message does not remove it from there.
- **Removing the config.** Unless `deleteOnRemove` is `false` or the service's removal policy keeps data stores, taking the mailboxes out of the config (or renaming the feature's store or drive) deletes every stored message at the next deploy.
- **Retention.** `retentionDays` is required. A number deletes messages automatically after that many days; `null` keeps each one until someone deletes it, which is a decision to keep personal data indefinitely.

## Signature

```typescript
function defineMailboxes(
  mailboxes: MailboxDefinition[],
  options: MailboxesOptions,
): QPQConfig;
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `mailboxes[].name` | `string` | Lower-case letters, digits and hyphens. Part of resource names and route paths. |
| `mailboxes[].rootAddresses` | `string[]` | The local parts the mailbox receives at the site root. At least one. |
| `options.routeAuthSettings` | `RouteAuthSettings` | The login every route requires. |
| `options.retentionDays` | `number \| null` | Days a message is kept, or `null` to keep it until deleted. |
| `options.deleteOnRemove` | `boolean` | Optional. `false` keeps the stored mail if the mailboxes leave the config, `true` deletes it. Left out, the store and drive follow the service's data store removal policy. |
| `options.basePath` | `` `/${string}` `` | Root of the routes. Defaults to `/mailbox`. |
| `options.version` | `number` | Route version. Defaults to `1`. |

## Related

- [defineEmailReceivingDomain](../webserver/email-receiving-domain.md): `receiveAtRoot`, and what it needs.
- [defineEmailReceiver](../webserver/email-receiver.md): the receiver each mailbox is built on.
- [defineTenantedEmailReceiver](./tenanted-email-receiver.md): routing mail to tenants instead of storing it.
