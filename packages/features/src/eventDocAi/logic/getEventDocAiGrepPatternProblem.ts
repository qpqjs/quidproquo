import { Nullable } from '@qpqjs/core';

import { EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS } from '../constants/eventDocAiChatFileToolLimits';

type Group = { repeats: boolean; alternates: boolean };

// Whether a repeat starts at this index: *, +, or {n,} and {n,m}. A plain ? only makes something optional.
const isRepeatAt = (pattern: string, index: number): boolean =>
  pattern[index] === '*' || pattern[index] === '+' || /^\{\d+,\d*\}/.test(pattern.slice(index));

// Walks the pattern once, keeping a stack of open groups. A group that is itself repeated and holds a repeat or a
// choice inside it is the shape that can take longer than the life of the universe on a few dozen characters.
const hasRepeatInsideRepeat = (pattern: string): boolean => {
  const open: Group[] = [{ repeats: false, alternates: false }];
  let inClass = false;

  for (let index = 0; index < pattern.length; index++) {
    const char = pattern[index];
    const group = open[open.length - 1]!;

    if (char === '\\') {
      index++;
    } else if (inClass) {
      inClass = char !== ']';
    } else if (char === '[') {
      inClass = true;
    } else if (char === '(') {
      open.push({ repeats: false, alternates: false });
    } else if (char === '|') {
      group.alternates = true;
    } else if (char === ')' && open.length > 1) {
      const closed = open.pop()!;
      const parent = open[open.length - 1]!;
      const repeated = isRepeatAt(pattern, index + 1);

      if (repeated && (closed.repeats || closed.alternates)) {
        return true;
      }

      parent.repeats = parent.repeats || repeated || closed.repeats;
    } else if (isRepeatAt(pattern, index)) {
      group.repeats = true;
    }
  }

  return false;
};

const compiles = (pattern: string): boolean => {
  try {
    new RegExp(pattern, 'gi');

    return true;
  } catch {
    return false;
  }
};

/**
 * What is wrong with a search pattern, as a sentence for the model that wrote it, or null when it may be run. A
 * model writes the pattern, and a file it has read may have told it what to write, so the pattern is checked
 * before it touches any text: it must be short, must be a pattern at all, and must not be one of the shapes that
 * can run for a very long time. This is a guard on shape and not a proof; the limits on how much text one search
 * reads are the other half.
 */
export const getEventDocAiGrepPatternProblem = (pattern: unknown): Nullable<string> => {
  if (typeof pattern !== 'string' || pattern.length === 0) {
    return 'Give a pattern to search for.';
  }

  if (pattern.length > EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS.grepPatternMaxLength) {
    return `That pattern is too long. Use one of at most ${EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS.grepPatternMaxLength} characters.`;
  }

  if (!compiles(pattern)) {
    return 'That is not a valid pattern. Search for plain words, or fix the pattern.';
  }

  if (/\\[1-9]|\\k</.test(pattern) || hasRepeatInsideRepeat(pattern)) {
    return 'That pattern is too complicated to run safely. Use a simpler one: plain words, or a pattern with no repeat inside a repeated group and no back-reference.';
  }

  return null;
};
