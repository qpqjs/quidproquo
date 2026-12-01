import { createActionRequester } from '../../logic/actions';
import type { FileCopyPdfPagesResult } from './types/FileCopyPdfPagesResult';
import { FileActionType } from './FileActionType';

/**
 * Copies a run of pages out of a PDF on a drive into a new PDF on the same drive. The pages are copied as they
 * are, with their layout, pictures and text, and nothing is drawn. The PDF they come from is not changed. Pages are
 * counted from 1, and both ends of the run are included.
 */
export const askFileCopyPdfPages = createActionRequester<FileCopyPdfPagesResult>()({
  actionType: FileActionType.CopyPdfPages,
  errorTypes: [
    'FileNotFound', // no object exists at the given filepath
    'InvalidScope', // scope is not a valid single path segment
    'Invalid', // the file is not a readable PDF, is damaged, or is locked with a password
    'OutOfRange', // the pages asked for are not pages the PDF has
    'TooLarge', // the file is bigger, or more pages were asked for, than is copied in one go
  ],
  getPayload: (drive: string, filepath: string, targetFilepath: string, fromPage: number, toPage: number, scope?: string) => ({
    drive,
    filepath,
    targetFilepath,
    fromPage,
    toPage,
    scope,
  }),
});
