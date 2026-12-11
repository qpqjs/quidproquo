import { askFileGenerateTemporarySecureUrl, AskResponse } from '@qpqjs/core';

import { askEventDocStoreReadOrThrow } from '../context/askEventDocStoreReadOrThrow';
import { EventDocAssetDownloadUrl, EventDocAssetDownloadUrlOptions } from '../models';
import { askEventDocResolveScope } from './askEventDocResolveScope';
import { eventDocAssetPath } from './eventDocAssetPath';

const ASSET_DOWNLOAD_TTL_MS = 15 * 60 * 1000;

/** Short-lived presigned GET url for an asset's bytes. */
export function* askEventDocGenerateAssetDownloadUrl(
  docId: string,
  assetId: string,
  options?: EventDocAssetDownloadUrlOptions,
): AskResponse<EventDocAssetDownloadUrl> {
  const { storageDriveName } = yield* askEventDocStoreReadOrThrow();
  const scope = yield* askEventDocResolveScope();

  const url = yield* askFileGenerateTemporarySecureUrl(storageDriveName, eventDocAssetPath(docId, assetId), ASSET_DOWNLOAD_TTL_MS, scope, {
    cacheControl: options?.cacheControl,
  });

  return { url };
}
