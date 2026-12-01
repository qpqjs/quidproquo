import {
  actionResult,
  actionResultError,
  askFileCopyPdfPages,
  askFileReadBinaryContents,
  askFileWriteBinaryContents,
  createActionProcessor,
  createImplementationRuntime,
  generateUuid,
  ProcessorFor,
  QPQConfig,
} from '@qpqjs/core';

import { copyPdfPages } from './utils/copyPdfPages';
import { FileCopyPdfPagesError } from './utils/FileCopyPdfPagesError';
import { FILE_COPY_PDF_PAGES_LIMITS } from './utils/fileCopyPdfPagesLimits';

const READ_ERRORS: Record<string, string> = {
  [askFileReadBinaryContents.errorType.FileNotFound]: askFileCopyPdfPages.errorType.FileNotFound,
  [askFileReadBinaryContents.errorType.InvalidScope]: askFileCopyPdfPages.errorType.InvalidScope,
};

const WRITE_ERRORS: Record<string, string> = {
  [askFileWriteBinaryContents.errorType.InvalidScope]: askFileCopyPdfPages.errorType.InvalidScope,
};

// The last part of a path on a drive.
const basename = (filepath: string): string => filepath.split('/').pop() ?? filepath;

const getProcessFileCopyPdfPages = (qpqConfig: QPQConfig): ProcessorFor<typeof askFileCopyPdfPages> => {
  return async (
    { drive, filepath, targetFilepath, fromPage, toPage, scope },
    session,
    actionProcessors,
    logger,
    updateSession,
    dynamicModuleLoader,
    streamRegistry,
  ) => {
    // The PDF is read and the new one written through whichever file processors this runtime has, so this one
    // processor serves a bucket in the cloud and a folder on disk alike.
    const resolveStory = createImplementationRuntime(
      qpqConfig,
      [`File PDF pages: ${drive}/${filepath}`],
      () => new Date().toISOString(),
      generateUuid,
      session,
      actionProcessors,
      logger,
      dynamicModuleLoader,
      streamRegistry,
    );
    const read = await resolveStory(askFileReadBinaryContents, [drive, filepath, scope]);

    if (read.error) {
      // The read's own names for "not there" and "bad scope" become this action's names for the same things.
      return actionResultError(READ_ERRORS[read.error.errorType] ?? read.error.errorType, read.error.errorText);
    }

    const bytes = Buffer.from(read.result.base64Data, 'base64');

    if (bytes.byteLength > FILE_COPY_PDF_PAGES_LIMITS.maxBytes) {
      return actionResultError(
        askFileCopyPdfPages.errorType.TooLarge,
        `The file is ${bytes.byteLength} bytes; pages are copied out of at most ${FILE_COPY_PDF_PAGES_LIMITS.maxBytes}.`,
      );
    }

    try {
      const copied = await copyPdfPages(new Uint8Array(bytes), fromPage, toPage, FILE_COPY_PDF_PAGES_LIMITS.maxPages);
      const written = await resolveStory(askFileWriteBinaryContents, [
        drive,
        targetFilepath,
        {
          base64Data: Buffer.from(copied.bytes).toString('base64'),
          filename: basename(targetFilepath),
          mimetype: 'application/pdf',
        },
        undefined,
        scope,
      ]);

      if (written.error) {
        return actionResultError(WRITE_ERRORS[written.error.errorType] ?? written.error.errorType, written.error.errorText);
      }

      return actionResult({ pageCount: toPage - fromPage + 1, sourcePageCount: copied.sourcePageCount, size: copied.bytes.byteLength });
    } catch (error) {
      if (error instanceof FileCopyPdfPagesError) {
        return actionResultError(askFileCopyPdfPages.errorType[error.code], error.message);
      }

      throw error;
    }
  };
};

/**
 * Copies pages out of a PDF into a new one. Like reading a file's text, it is here among the processors every Node
 * runtime starts from, because the work is the same wherever the file is kept: the bytes come from, and go back
 * through, that runtime's own file processors.
 */
export const getFileCopyPdfPagesActionProcessor = createActionProcessor(askFileCopyPdfPages, getProcessFileCopyPdfPages);
