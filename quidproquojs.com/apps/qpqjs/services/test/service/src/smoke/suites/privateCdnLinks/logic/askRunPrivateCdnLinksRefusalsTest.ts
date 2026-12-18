import { QpqjsServiceEnum } from '@qpqjs/constants';
import {
  askConfigGetApplicationInfo,
  askFileDelete,
  askFileGenerateTemporarySecureUrl,
  askNetworkRequest,
  askPlatformDelay,
  AskResponse,
  HTTPMethod,
} from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { PRIVATE_CDN_LINKS_DRIVE } from '../constants/PRIVATE_CDN_LINKS_DRIVE';
import { askPrivateCdnLinksUploadProbe } from './askPrivateCdnLinksUploadProbe';

/** The app deploys to one region; the bucket's regional endpoint is the one a direct reader would try. */
const BUCKET_REGION = 'ap-southeast-2';

/** Sends one request and checks it was refused with a 403. */
function* askExpectRefused(what: string, method: HTTPMethod, url: string, body?: string): AskResponse<void> {
  const response = yield* askNetworkRequest<string, string>(method, url, { body, responseType: 'text' });
  yield* askSmokeAssert(response.status === 403, `${what} returned [${response.status}], expected 403`);
}

/** Nothing reaches the file without a valid link: no signature, an expired link, the wrong method, or the bucket itself. */
export function* askRunPrivateCdnLinksRefusalsTest(): AskResponse<void> {
  const { filepath } = yield* askPrivateCdnLinksUploadProbe();

  const downloadUrl = yield* askFileGenerateTemporarySecureUrl(PRIVATE_CDN_LINKS_DRIVE, filepath, 60_000);
  yield* askExpectRefused('a download with no signature', 'GET', downloadUrl.split('?')[0]!);
  yield* askExpectRefused('a download link used to upload', 'PUT', downloadUrl, 'overwritten');

  const shortUrl = yield* askFileGenerateTemporarySecureUrl(PRIVATE_CDN_LINKS_DRIVE, filepath, 1_000);
  yield* askPlatformDelay(3_000);
  yield* askExpectRefused('an expired download link', 'GET', shortUrl);

  const info = yield* askConfigGetApplicationInfo();
  const bucketName = [PRIVATE_CDN_LINKS_DRIVE, info.name, QpqjsServiceEnum.Test, info.environment, info.feature].filter(Boolean).join('-');
  yield* askExpectRefused('a direct read of the bucket', 'GET', `https://${bucketName}.s3.${BUCKET_REGION}.amazonaws.com/${filepath}`);

  yield* askFileDelete(PRIVATE_CDN_LINKS_DRIVE, [filepath]);
}
