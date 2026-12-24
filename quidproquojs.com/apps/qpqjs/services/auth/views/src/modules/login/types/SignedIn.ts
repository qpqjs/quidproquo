import { SignedInUser } from '@qpqjs/auth-models';

/** Who signed in, and whether they used a password to do it. Someone who came through an identity provider may not have one. */
export type SignedIn = {
  user: SignedInUser;
  usedPassword: boolean;
};
