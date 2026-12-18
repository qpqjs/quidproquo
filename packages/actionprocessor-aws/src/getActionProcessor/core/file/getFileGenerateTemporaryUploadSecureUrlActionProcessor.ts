import { qpqConfigAwsUtils } from '@qpqjs/config-aws';
import {
  actionResult,
  actionResultError,
  actionResultErrorFromCaughtError,
  askFileGenerateTemporaryUploadSecureUrl,
  composeStorageDriveFilePathOrThrow,
  createActionProcessor,
  ProcessorFor,
  QPQConfig,
  transientErrorMap,
} from '@qpqjs/core';
import { PrivateCDNStorageDriveLinkDoor, qpqWebServerUtils } from '@qpqjs/webserver';

import { generatePrivateCDNStorageDriveLink } from '../../../logic/cloudFront/generatePrivateCDNStorageDriveLink';
import { generatePresignedUploadUrl } from '../../../logic/s3/generatePresignedUploadUrl';
import { resolveStorageDriveBucketName } from './utils';

// SigV4 presigned URLs cannot expire more than 7 days in the future
const maxExpirationMs = 7 * 24 * 60 * 60 * 1000;

const getProcessFileGenerateTemporaryUploadSecureUrl = (qpqConfig: QPQConfig): ProcessorFor<typeof askFileGenerateTemporaryUploadSecureUrl> => {
  return async ({ drive, filepath, expirationMs, contentType, contentDisposition, scope }, session) => {
    if (expirationMs > maxExpirationMs) {
      return actionResultError(
        askFileGenerateTemporaryUploadSecureUrl.errorType.ExpirationTooLong,
        'Expiration exceeds the 7 day maximum for presigned URLs',
      );
    }

    try {
      const objectKey = composeStorageDriveFilePathOrThrow(qpqConfig, drive, scope, filepath);
      const region = qpqConfigAwsUtils.getApplicationModuleDeployRegion(qpqConfig);

      // A drive behind a private CDN web entry takes uploads through that entry. Its link cannot fix the content
      // type or disposition the way an S3 link does: the upload sends them as headers, unchecked.
      const privateCDNWebEntry = qpqWebServerUtils.getPrivateCDNWebEntryForStorageDrive(qpqConfig, drive);
      const url = privateCDNWebEntry
        ? await generatePrivateCDNStorageDriveLink(
            privateCDNWebEntry,
            qpqConfig,
            region,
            PrivateCDNStorageDriveLinkDoor.Upload,
            objectKey,
            expirationMs,
          )
        : await generatePresignedUploadUrl(
            resolveStorageDriveBucketName(drive, qpqConfig),
            objectKey,
            region,
            expirationMs,
            session.correlation,
            contentType,
            contentDisposition,
          );

      return actionResult(url);
    } catch (error: unknown) {
      // Name-keyed, not instanceof: under npm link / module federation the
      // error can come from another copy of @qpqjs/core.
      return actionResultErrorFromCaughtError(error, {
        ...transientErrorMap(),
        InvalidScopeError: (error) => actionResultError(askFileGenerateTemporaryUploadSecureUrl.errorType.InvalidScope, error.message),
      });
    }
  };
};

export const getFileGenerateTemporaryUploadSecureUrlActionProcessor = createActionProcessor(
  askFileGenerateTemporaryUploadSecureUrl,
  getProcessFileGenerateTemporaryUploadSecureUrl,
);
