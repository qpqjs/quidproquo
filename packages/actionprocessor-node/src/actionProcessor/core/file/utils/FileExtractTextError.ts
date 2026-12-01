/**
 * Why a file's text could not be read, as one of the action's own error names, so the processor can answer it as
 * that error and not as an unknown failure.
 */
export class FileExtractTextError extends Error {
  readonly code: 'Invalid' | 'TooLarge';

  constructor(code: 'Invalid' | 'TooLarge', message: string) {
    super(message);
    this.name = 'FileExtractTextError';
    this.code = code;
  }
}
