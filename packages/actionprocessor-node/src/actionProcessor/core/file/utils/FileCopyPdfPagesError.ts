/**
 * Why pages could not be copied out of a PDF, as one of the action's own error names, so the processor can answer it
 * as that error and not as an unknown failure.
 */
export class FileCopyPdfPagesError extends Error {
  readonly code: 'Invalid' | 'OutOfRange' | 'TooLarge';

  constructor(code: 'Invalid' | 'OutOfRange' | 'TooLarge', message: string) {
    super(message);
    this.name = 'FileCopyPdfPagesError';
    this.code = code;
  }
}
