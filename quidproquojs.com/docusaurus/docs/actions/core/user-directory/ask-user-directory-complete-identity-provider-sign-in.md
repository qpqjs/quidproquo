---
title: askUserDirectoryCompleteIdentityProviderSignIn
description: Finish a login with Google or another identity provider.
---

# askUserDirectoryCompleteIdentityProviderSignIn

Finishes a login started with [askUserDirectoryStartIdentityProviderSignIn](./ask-user-directory-start-identity-provider-sign-in.md), with the `code` in the address the browser came back with. The browser must first check that the `state` it came back with is the one the login started with.

- **Action type:** `UserDirectoryActionType.CompleteIdentityProviderSignIn`
- **On AWS:** not implemented for Cognito yet. Works for a directory on [WorkOS](../../../config/workos/workos-user-directories.md).

```typescript
import { askUserDirectoryCompleteIdentityProviderSignIn } from '@qpqjs/core';

export function* askFinishGoogleSignIn(code: string, codeVerifier: string) {
  return yield* askUserDirectoryCompleteIdentityProviderSignIn(
    'app-users',
    code,
    codeVerifier,
    'https://app.example.com/login/callback',
  );
}
```

## Signature

```typescript
function* askUserDirectoryCompleteIdentityProviderSignIn(
  userDirectoryName: string,
  code: string,
  codeVerifier: string,
  redirectUri: string,
): AskResponse<AuthenticateUserResponse>;
```

## Returns

`AuthenticateUserResponse`, the same as [askUserDirectoryAuthenticateUser](./ask-user-directory-authenticate-user.md): tokens, or a challenge when a second factor is still needed.

## Errors

| Error | Meaning |
| --- | --- |
| `errorType.Unauthorized` | The code is wrong, used or expired, or this person may not log in. They have to start again. |
| `errorType.LimitExceeded` | Too many attempts; back off and retry later. |

## Related

- [askUserDirectoryStartIdentityProviderSignIn](./ask-user-directory-start-identity-provider-sign-in.md)
