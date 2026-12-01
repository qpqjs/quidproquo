const KB = 1024;
const MB = KB * 1024;

const oneDecimal = (value: number): string => String(Math.round(value * 10) / 10);

/** A file's size in bytes as a short label, like 512B, 84.3KB or 2.1MB. */
export const formatEventDocAiFileSize = (bytes: number): string => {
  if (bytes < KB) {
    return `${bytes}B`;
  }

  return bytes < MB ? `${oneDecimal(bytes / KB)}KB` : `${oneDecimal(bytes / MB)}MB`;
};
