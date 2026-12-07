import { Nullable } from '@qpqjs/core';

const SECONDS_PER_DAY = 24 * 60 * 60;

/** The expiry, in seconds since 1970, of a message received at `receivedAt` and kept `retentionDays`; undefined when it is kept until deleted. */
export const mailboxExpiry = (receivedAt: string, retentionDays: Nullable<number>): number | undefined =>
  retentionDays === null ? undefined : Math.floor(new Date(receivedAt).getTime() / 1000) + retentionDays * SECONDS_PER_DAY;
