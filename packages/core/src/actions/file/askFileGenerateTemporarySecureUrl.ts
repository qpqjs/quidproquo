import { createActionRequester } from '../../logic/actions';
import type { FileGenerateTemporarySecureUrlOptions } from './types/FileGenerateTemporarySecureUrlOptions';
import { FileActionType } from './FileActionType';

export const askFileGenerateTemporarySecureUrl = createActionRequester<string>()({
  actionType: FileActionType.GenerateTemporarySecureUrl,
  errorTypes: [
    'ExpirationTooLong', // requested expiry exceeds max length of time possible
    'InvalidScope', // scope is not a valid single path segment
  ],
  getPayload: (drive: string, filepath: string, expirationMs: number, scope?: string, options?: FileGenerateTemporarySecureUrlOptions) => ({
    drive,
    filepath,
    expirationMs,
    scope,
    downloadFilename: options?.downloadFilename,
    cacheControl: options?.cacheControl,
  }),
});
