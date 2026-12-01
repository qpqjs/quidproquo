import { createActionRequester } from '../../logic/actions';
import type { FileExtractTextResult } from './types/FileExtractTextResult';
import { FileActionType } from './FileActionType';

/**
 * Reads the text out of a file on a drive, page by page. A PDF answers its own pages; a text file is split into
 * pages of a set number of lines, so a caller can read any file a part at a time. The file itself is not changed.
 */
export const askFileExtractText = createActionRequester<FileExtractTextResult>()({
  actionType: FileActionType.ExtractText,
  errorTypes: [
    'FileNotFound', // no object exists at the given filepath
    'InvalidScope', // scope is not a valid single path segment
    'Unsupported', // the media type is not one text can be read from
    'Invalid', // the file is not what its media type says, is damaged, or is locked with a password
    'TooLarge', // the file is bigger, or has more pages, than is read in one go
  ],
  getPayload: (drive: string, filepath: string, mediaType: string, scope?: string) => ({ drive, filepath, mediaType, scope }),
});
