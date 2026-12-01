/**
 * How much one call of a chat file tool may do. Each keeps a single answer small enough to sit in a conversation,
 * and the search limits bound the work a pattern written by a model can cause. A call past a limit is answered
 * with what fitted and how to ask for less, never with a bare error.
 */
export const EVENT_DOC_AI_CHAT_FILE_TOOL_LIMITS = {
  grepPatternMaxLength: 200,
  // How many matches one search answers. More are counted, up to grepMaxCounted, and the answer says so.
  grepMaxMatches: 20,
  grepMaxCounted: 1000,
  // Characters of the file shown either side of a match.
  grepSnippetRadius: 100,
  // Characters of the file one search reads before it stops and says where it got to.
  grepMaxSearchedChars: 2_000_000,
  readMaxPages: 10,
  readMaxCharsPerPage: 12_000,
  // The biggest image shown to the model as it is. Nothing here makes an image smaller yet.
  viewImageMaxBytes: 3_500_000,
  // How many pages of a PDF are shown as they look in one call, and the biggest those pages may be together.
  viewPagesMaxPages: 5,
  viewPagesMaxBytes: 4_000_000,
  // The biggest document, in bytes and in pages, handed to the model whole. Past either the model refuses it.
  wholeFileMaxBytes: 4_000_000,
  wholeFileMaxPages: 100,
  // The kinds of document a model takes whole. Anything else is read as text.
  wholeFileMediaTypes: ['application/pdf', 'text/plain', 'text/csv', 'text/markdown'],
};
