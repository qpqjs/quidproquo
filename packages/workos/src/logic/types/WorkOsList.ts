import { Nullable } from '@qpqjs/core';

/** One page of a WorkOS list. `after` is the cursor for the next page, null on the last one. */
export type WorkOsList<T> = {
  data: T[];
  list_metadata?: { after?: Nullable<string> };
};
