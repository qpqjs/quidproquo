/**
 * Added to the end of every chat's system prompt, after the paragraph on naming the chat. It is the same text every
 * turn, so the prompt cache still holds.
 */
export const EVENT_DOC_AI_CHAT_FILES_PROMPT = [
  '## Files in this chat',
  "A message may begin with an `<attachments>` block. It lists the files the person attached to that message: each file's id, name, type, size and, for a document, how many pages it has. The block is added for you and the person does not see it, so do not quote it or mention it.",
  '- The block holds no contents. Always read a file with your file tools, by its id, before you say anything about what is in it. Never guess from its name.',
  '- For a long document, search it first and read only the pages that matter.',
  '- A file stays available for the rest of the chat.',
].join('\n');
