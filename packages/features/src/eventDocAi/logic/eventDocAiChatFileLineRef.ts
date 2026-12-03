/**
 * The short name readPages gives one line of a file, for a model to copy back when it says where it read something:
 * the page, then the line's place on that page, both counted from 1. "3:15" is the fifteenth line of page 3.
 */
export const eventDocAiChatFileLineRef = (page: number, line: number): string => `${page}:${line}`;
