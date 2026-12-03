import {
  actionResult,
  actionResultError,
  askFileExtractText,
  askFileReadBinaryContents,
  createActionProcessor,
  createImplementationRuntime,
  FILE_EXTRACT_TEXT_VERSION,
  FileTextPage,
  generateUuid,
  ProcessorFor,
  QPQConfig,
} from '@qpqjs/core';

import { extractPdfPages } from './utils/extractPdfPages';
import { FileExtractTextError } from './utils/FileExtractTextError';
import { FILE_EXTRACT_TEXT_LIMITS } from './utils/fileExtractTextLimits';
import { splitTextIntoPages } from './utils/splitTextIntoPages';

const PDF_MEDIA_TYPE = 'application/pdf';

// Json and xml are text too, though their media types do not say so.
const isTextMediaType = (mediaType: string): boolean =>
  mediaType.startsWith('text/') || mediaType === 'application/json' || mediaType === 'application/xml';

const READ_ERRORS: Record<string, string> = {
  [askFileReadBinaryContents.errorType.FileNotFound]: askFileExtractText.errorType.FileNotFound,
  [askFileReadBinaryContents.errorType.InvalidScope]: askFileExtractText.errorType.InvalidScope,
};

// The first part of a media type, without any "; charset=..." that follows it.
const baseMediaType = (mediaType: string): string => (mediaType.split(';')[0] ?? '').trim().toLowerCase();

const extractPages = async (bytes: Buffer, mediaType: string): Promise<FileTextPage[]> =>
  mediaType === PDF_MEDIA_TYPE
    ? extractPdfPages(new Uint8Array(bytes), FILE_EXTRACT_TEXT_LIMITS.maxPages)
    : splitTextIntoPages(bytes.toString('utf8'), FILE_EXTRACT_TEXT_LIMITS.textLinesPerPage);

const getProcessFileExtractText = (qpqConfig: QPQConfig): ProcessorFor<typeof askFileExtractText> => {
  return async ({ drive, filepath, mediaType, scope }, session, actionProcessors, logger, updateSession, dynamicModuleLoader, streamRegistry) => {
    const type = baseMediaType(mediaType);

    if (type !== PDF_MEDIA_TYPE && !isTextMediaType(type)) {
      return actionResultError(askFileExtractText.errorType.Unsupported, `Text cannot be read from a file of type ${mediaType}.`);
    }

    // The file is read through whichever file processor this runtime has, so this one processor serves a bucket in
    // the cloud and a folder on disk alike.
    const resolveStory = createImplementationRuntime(
      qpqConfig,
      [`File text: ${drive}/${filepath}`],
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
      const errorType = READ_ERRORS[read.error.errorType] ?? read.error.errorType;

      return actionResultError(errorType, read.error.errorText);
    }

    const bytes = Buffer.from(read.result.base64Data, 'base64');

    if (bytes.byteLength > FILE_EXTRACT_TEXT_LIMITS.maxBytes) {
      return actionResultError(
        askFileExtractText.errorType.TooLarge,
        `The file is ${bytes.byteLength} bytes; at most ${FILE_EXTRACT_TEXT_LIMITS.maxBytes} are read.`,
      );
    }

    try {
      const pages = await extractPages(bytes, type);

      if (pages.length > FILE_EXTRACT_TEXT_LIMITS.maxPages) {
        return actionResultError(
          askFileExtractText.errorType.TooLarge,
          `The file has ${pages.length} pages; at most ${FILE_EXTRACT_TEXT_LIMITS.maxPages} are read.`,
        );
      }

      return actionResult({ version: FILE_EXTRACT_TEXT_VERSION, pageCount: pages.length, pages });
    } catch (error) {
      if (error instanceof FileExtractTextError) {
        return actionResultError(askFileExtractText.errorType[error.code], error.message);
      }

      throw error;
    }
  };
};

/**
 * Reads a file's text page by page. It is here, among the processors every Node runtime starts from, and not with
 * each runtime's own file processors, because the work is the same wherever the file is kept: the bytes come from
 * that runtime's own read, and the reading is done here.
 */
export const getFileExtractTextActionProcessor = createActionProcessor(askFileExtractText, getProcessFileExtractText);
