import { Nullable } from '@qpqjs/core';

/** The part of a WorkOS user this package reads. */
export type WorkOsUser = {
  id: string;
  email: string;
  email_verified: boolean;
  name?: Nullable<string>;
  first_name?: Nullable<string>;
  last_name?: Nullable<string>;
  locale?: Nullable<string>;
  profile_picture_url?: Nullable<string>;
};
