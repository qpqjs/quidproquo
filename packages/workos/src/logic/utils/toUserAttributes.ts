import { UserAttributes } from '@qpqjs/core';

import { WorkOsUser } from '../types';

/** A WorkOS user as user directory attributes. */
export const toUserAttributes = (user: WorkOsUser): UserAttributes => ({
  userId: user.id,
  email: user.email,
  emailVerified: user.email_verified,
  name: user.name ?? undefined,
  givenName: user.first_name ?? undefined,
  familyName: user.last_name ?? undefined,
  locale: user.locale ?? undefined,
  picture: user.profile_picture_url ?? undefined,
});
