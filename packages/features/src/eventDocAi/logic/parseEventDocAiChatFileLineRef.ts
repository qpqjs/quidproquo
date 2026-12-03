import type { Nullable } from '@qpqjs/core';

const LINE_REF = /^\s*\[?(\d{1,6}):(\d{1,6})\]?\s*$/;

/**
 * Reads a line's short name back into its page and its place on the page, or null when it is not one. A model sends
 * it, so it is read loosely: with or without the square brackets readPages shows it in.
 */
export const parseEventDocAiChatFileLineRef = (ref: unknown): Nullable<{ page: number; line: number }> => {
  const match = typeof ref === 'string' ? LINE_REF.exec(ref) : null;

  return match ? { page: Number(match[1]), line: Number(match[2]) } : null;
};
