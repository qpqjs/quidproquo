/** What a search of a chat file's text found. */
export type EventDocAiChatFileGrepResult = {
  // The first matches, in page order, each with the text around it.
  matches: { page: number; snippet: string }[];
  // How many matches were counted. When countCapped, there are at least this many.
  total: number;
  countCapped: boolean;
  // The last page searched; less than the file's page count when the search stopped early.
  lastPageSearched: number;
};
