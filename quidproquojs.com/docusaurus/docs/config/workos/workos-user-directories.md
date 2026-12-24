---
title: defineWorkOsUserDirectories
description: Use WorkOS as the login provider behind one or more user directories.
---

# defineWorkOsUserDirectories

Lists the user directories that [WorkOS](https://workos.com) looks after. For a listed directory, logins, tokens and user lookups made with the User Directory actions go to WorkOS. Stories do not change. A directory that is not listed keeps the provider it had, so both can be used side by side.

The directory itself is still declared with [defineUserDirectory](../core/user-directory.md) (or [defineAuthSystem](../webserver/auth-system.md)).

`@qpqjs/workos` is at an early stage. See [What works](#what-works) before you move a directory to it.

```bash
npm install @qpqjs/workos
```

```typescript
import { defineUserDirectory } from '@qpqjs/core';
import { defineWorkOsUserDirectories } from '@qpqjs/workos';

export default [
  defineUserDirectory('users', { legacyPreferredUsernameEmail: false }),
  defineWorkOsUserDirectories([{ userDirectoryName: 'users', clientId: 'client_123' }]),
];
```

## Signature

```typescript
function defineWorkOsUserDirectories(
  userDirectories: QPQConfigAdvancedWorkOsUserDirectorySettings[],
): QPQConfig;
```

## Parameters

### `userDirectories` — `QPQConfigAdvancedWorkOsUserDirectorySettings[]` (required)

One entry for each directory to hand to WorkOS.

| Property | Type | Description |
| --- | --- | --- |
| `userDirectoryName` | `string` | The name the directory was given in `defineUserDirectory`. |
| `clientId` | `string` | The WorkOS application's client id (`client_...`). It is public, so it is fine in config. |
| `owner` | `CrossModuleOwner<'secretName'>` | The service that owns the API key secret, when it is not this one. |
| `deprecated` | `boolean` | Inherited from `QPQConfigAdvancedSettings`. |

Listing the same directory name or the same client id twice throws an error.

## Returns

The config for each directory (its WorkOS setting and its API key [secret](../core/secret.md)), plus the [action processors](../core/action-processors.md) that send its calls to WorkOS.

## What works

| Action | On a WorkOS directory |
| --- | --- |
| `askUserDirectoryAuthenticateUser` | Email and password. Answers a challenge when WorkOS wants an authenticator code, or an authenticator to be set up. Custom sign in is not supported. |
| `askUserDirectoryAssociateSoftwareToken`, `askUserDirectoryRespondToAuthChallenge` | Authenticator apps only. The challenge `session` is encrypted and lasts ten minutes. |
| `askUserDirectoryStartIdentityProviderSignIn`, `askUserDirectoryCompleteIdentityProviderSignIn` | Google and Apple. |
| `askUserDirectoryForgotPassword` | WorkOS emails a link, not a code to type. |
| `askUserDirectoryConfirmForgotPassword` | Pass the link's `token` as the code. The username is not used. |
| `askUserDirectoryChangePassword` | Ends the user's other sessions. |
| `askUserDirectoryRefreshToken` | Supported. |
| `askUserDirectoryRevokeRefreshToken` | Ends the one session the token belongs to. |
| `askUserDirectorySignOutUser` | Ends every session the user has open. |
| `askUserDirectoryDecodeAccessToken`, `askUserDirectoryReadAccessToken`, `askUserDirectorySetAccessToken` | Supported. Tokens are checked against the client's signing keys. |
| `askUserDirectoryGetUserAttributes` | Takes an email address or a WorkOS user id. |
| `askUserDirectoryGetUserAttributesByUserId` | Supported. |

These fail with a `NotImplemented` error: `askUserDirectoryConfirmEmailVerification`, `askUserDirectoryCreateUser`, `askUserDirectoryGetUsers`, `askUserDirectoryGetUsersByAttribute`, `askUserDirectoryRequestEmailVerification`, `askUserDirectorySetPassword` and `askUserDirectorySetUserAttributes`. Signing in to an account that WorkOS wants a verified email, an organization choice or single sign on for fails the same way.

## Notes

- **The API key is a secret.** Each directory gets one named `workos-<userDirectoryName>-api-key`. Set its value the way you set any other secret, never in config.
- **List the directory in every service that checks its tokens**, not only the one users log in through. A service without the setting checks them against the other provider and refuses them.
- **Usernames are WorkOS user ids.** An access token holds only the id. To give `displayName` something better to show, add a `display_name` claim to the environment's JWT template.
- **Sign up.** This package never creates users. Turn sign up off in WorkOS if only people you add should get in.
- **Set up in the WorkOS dashboard.** Under the application's redirects, add every address Google and Apple logins come back to, and set the password reset address to a page of yours that reads `token` from the address. Whether a second factor is required is set there too.
- **Google and Apple.** A WorkOS staging environment has shared credentials for testing. A production one needs your own. Someone who hides their email from Apple comes back with a relay address, which does not match a user added under their real one.
- **Every directory needs its own client id.** Applications in one WorkOS environment share the same users, so directories that must keep their users apart need separate environments.

## Related

- [defineUserDirectory](../core/user-directory.md)
- [defineAuthSystem](../webserver/auth-system.md)
- [defineSecret](../core/secret.md)
