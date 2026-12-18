import { qpqConfigAwsUtils } from '@qpqjs/config-aws';
import {
  actionResult,
  actionResultError,
  actionResultErrorFromCaughtError,
  askFileGenerateTemporarySecureUrl,
  buildFileDownloadContentDisposition,
  composeStorageDriveFilePathOrThrow,
  createActionProcessor,
  ProcessorFor,
  QPQConfig,
  transientErrorMap,
} from '@qpqjs/core';
import { PrivateCDNStorageDriveLinkDoor, qpqWebServerUtils } from '@qpqjs/webserver';

import { generatePrivateCDNStorageDriveLink } from '../../../logic/cloudFront/generatePrivateCDNStorageDriveLink';
import { generatePresignedUrl } from '../../../logic/s3/generatePresignedUrl';
import { resolveStorageDriveBucketName } from './utils';

// SigV4 presigned URLs cannot expire more than 7 days in the future
const maxExpirationMs = 7 * 24 * 60 * 60 * 1000;

const getProcessFileGenerateTemporarySecureUrl = (qpqConfig: QPQConfig): ProcessorFor<typeof askFileGenerateTemporarySecureUrl> => {
  return async ({ drive, filepath, expirationMs, scope, downloadFilename, cacheControl }) => {
    if (expirationMs > maxExpirationMs) {
      return actionResultError(
        askFileGenerateTemporarySecureUrl.errorType.ExpirationTooLong,
        'Expiration exceeds the 7 day maximum for presigned URLs',
      );
    }

    try {
      const objectKey = composeStorageDriveFilePathOrThrow(qpqConfig, drive, scope, filepath);
      const region = qpqConfigAwsUtils.getApplicationModuleDeployRegion(qpqConfig);
      const contentDisposition = downloadFilename ? buildFileDownloadContentDisposition(downloadFilename) : undefined;

      // A drive behind a private CDN web entry hands out links to that entry, never to its bucket.
      const privateCDNWebEntry = qpqWebServerUtils.getPrivateCDNWebEntryForStorageDrive(qpqConfig, drive);
      const url = privateCDNWebEntry
        ? await generatePrivateCDNStorageDriveLink(
            privateCDNWebEntry,
            qpqConfig,
            region,
            PrivateCDNStorageDriveLinkDoor.Download,
            objectKey,
            expirationMs,
            {
              'response-content-disposition': contentDisposition,
              'response-cache-control': cacheControl,
            },
          )
        : await generatePresignedUrl(
            resolveStorageDriveBucketName(drive, qpqConfig),
            objectKey,
            region,
            expirationMs,
            contentDisposition,
            cacheControl,
          );

      return actionResult(url);
    } catch (error: unknown) {
      // Name-keyed, not instanceof: under npm link / module federation the
      // error can come from another copy of @qpqjs/core.
      return actionResultErrorFromCaughtError(error, {
        ...transientErrorMap(),
        InvalidScopeError: (error) => actionResultError(askFileGenerateTemporarySecureUrl.errorType.InvalidScope, error.message),
      });
    }
  };
};

export const getFileGenerateTemporarySecureUrlActionProcessor = createActionProcessor(
  askFileGenerateTemporarySecureUrl,
  getProcessFileGenerateTemporarySecureUrl,
);
