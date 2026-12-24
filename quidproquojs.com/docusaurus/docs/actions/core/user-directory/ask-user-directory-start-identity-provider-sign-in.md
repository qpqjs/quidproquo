---
title: askUserDirectoryStartIdentityProviderSignIn
description: Get the address that starts a login with Google or another identity provider.
---

# askUserDirectoryStartIdentityProviderSignIn

Starts a login with an identity provider, such as Google, for a [user directory](../../../config/core/user-directory.md). It answers the address to send the browser to. Finish with [askUserDirectoryCompleteIdentityProviderSignIn](./ask-user-directory-complete-identity-provider-sign-in.md) when the browser comes back.

- **Action type:** `UserDirectoryActionType.StartIdentityProviderSignIn`
- **On AWS:** not implemented for Cognito yet. Works for a directory on [WorkOS](../../../config/workos/workos-user-directories.md).

```typescript
import { askUserDirectoryStartIdentityProviderSignIn, UserDirectoryIdentityProvider } from '@qpqjs/core';

export function* askStartGoogleSignIn() {
  return yield* askUserDirectoryStartIdentityProviderSignIn(
    'app-users',
    UserDirectoryIdentityProvider.Google,
    'https://app.example.com/login/callback',
  );
}
```

## Signature

```typescript
function* askUserDirectoryStartIdentityProviderSignIn(
  userDirectoryName: string,
  identityProvider: UserDirectoryIdentityProvider,
  redirectUri: string,
): AskResponse<IdentityProviderSignIn>;
```

## Parameters

| Parameter | Type | Description |
| --- | --- | --- |
| `userDirectoryName` | `string` | Name of the directory. |
| `identityProvider` | `UserDirectoryIdentityProvider` | Who to log in with. `Google` or `Apple`. |
| `redirectUri` | `string` | Where the browser is sent back to. It has to be registered with the directory's provider. |

## Returns

`IdentityProviderSignIn`:

- `url`: where to send the browser.
- `state`: comes back in the address with the code. The browser has to check it is the same, or someone else could log a visitor in to their own account.
- `codeVerifier`: goes with the code to finish the login.

Keep `state` and `codeVerifier` in the browser that is logging in (session storage is fine) until it comes back, then remove them.

## Related

- [askUserDirectoryCompleteIdentityProviderSignIn](./ask-user-directory-complete-identity-provider-sign-in.md)
- [defineAuthSystem](../../../config/webserver/auth-system.md), which has routes for both halves
