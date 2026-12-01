// A browser often gives no type for these, so the name's ending decides.
const MEDIA_TYPE_BY_ENDING: Record<string, string> = {
  pdf: 'application/pdf',
  txt: 'text/plain',
  csv: 'text/csv',
  md: 'text/markdown',
  json: 'application/json',
};

/** The media type a file is uploaded into a chat as: the one the browser gave, or one read from the name when it gave none. */
export const eventDocAiChatFileMediaType = (filename: string, browserType: string): string => {
  const given = browserType.trim().toLowerCase();

  return given || MEDIA_TYPE_BY_ENDING[filename.split('.').pop()?.toLowerCase() ?? ''] || '';
};
