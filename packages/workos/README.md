# @qpqjs/workos

[WorkOS](https://workos.com) as the login provider behind the user directory actions in [quidproquo](https://github.com/qpqjs/quidproquo).

```bash
npm install @qpqjs/workos
```

## Status

Early. A directory on WorkOS can:

- sign in with an email and password or with Google or Apple, refresh, and sign out of one session or all of them
- ask for a code from an authenticator app, and set one up the first time
- reset a forgotten password by email, and change a password
- check access tokens
- look up a user by id or email

Everything else a user directory can do (creating, listing and updating users, email verification) answers a `NotImplemented` error for now. That
includes signing in to an account that WorkOS wants a verified email for.

## Setting it up

List each user directory that WorkOS should look after. The directory itself is still declared with `defineUserDirectory` (or `defineAuthSystem`).

```ts
import { defineWorkOsUserDirectories } from '@qpqjs/workos';

defineWorkOsUserDirectories([{ userDirectoryName: 'users', clientId: 'client_123' }]);
```

- `clientId` is public and safe to keep in config.
- The API key is a secret. Each directory gets one named `workos-<userDirectoryName>-api-key`. Set its value the way you set any other secret, never
  in config.
- A directory that is not listed keeps the provider it had, so both can be used side by side.
- List a directory in every service that checks its tokens, not only the one users log in through. A service without the setting checks them against
  the other provider and refuses them.
- Turn sign up off in WorkOS if only people you add should get in. This package never creates users.
- In the WorkOS dashboard, add every address Google and Apple logins come back to under the application's redirects, and point the password reset address at a
  page of yours that reads `token` from the address.
- An access token holds only the WorkOS user id. To give `displayName` something better to show, add a `display_name` claim to the environment's JWT
  template.
- Every directory needs its own client id. Applications in one WorkOS environment share the same users, so directories that must keep their users
  apart need separate environments.

## License

MIT. See [LICENSE](https://github.com/qpqjs/quidproquo/blob/main/LICENSE).
