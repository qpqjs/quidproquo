import { defineUserDirectory, QPQConfig } from 'quidproquo';

import { SMOKE_USER_DIRECTORY } from '../constants/SMOKE_USER_DIRECTORY';

/**
 * A user directory owned by the smoke service, on the current (non legacy) setup: sign in by email or
 * phone ignoring case, and the pre token generation trigger that puts the email on the access token.
 */
export const defineUserDirectorySmoke = (): QPQConfig => [defineUserDirectory(SMOKE_USER_DIRECTORY, { legacyPreferredUsernameEmail: false })];
