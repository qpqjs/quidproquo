/** Who is signed in, as `GET /v1/me` answers it. */
export type SignedInUser = {
  userId: string;
  email?: string;
  name?: string;
};
