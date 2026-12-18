import { askFileDelete, askFileGenerateTemporarySecureUrl, askFileReadTextContents, askNetworkRequest, AskResponse } from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { PRIVATE_CDN_LINKS_DRIVE } from '../constants/PRIVATE_CDN_LINKS_DRIVE';
import { askPrivateCdnLinksUploadProbe } from './askPrivateCdnLinksUploadProbe';

/** A file written through a signed upload link reads back the same through a signed download link, and is really in the drive. */
export function* askRunPrivateCdnLinksRoundTripTest(): AskResponse<void> {
  const { filepath, contents } = yield* askPrivateCdnLinksUploadProbe();

  const storedContents = yield* askFileReadTextContents(PRIVATE_CDN_LINKS_DRIVE, filepath);
  yield* askSmokeAssert(storedContents === contents, `the drive holds [${storedContents}], expected [${contents}]`);

  const downloadUrl = yield* askFileGenerateTemporarySecureUrl(PRIVATE_CDN_LINKS_DRIVE, filepath, 60_000);
  yield* askSmokeAssert(downloadUrl.includes('/download/'), `the download link does not go through the private web entry: ${downloadUrl}`);

  const response = yield* askNetworkRequest<string, undefined>('GET', downloadUrl, { responseType: 'text' });
  yield* askSmokeAssert(response.status === 200, `the download through the CDN returned [${response.status}]: ${response.data}`);
  yield* askSmokeAssert(response.data === contents, `the download through the CDN read [${response.data}], expected [${contents}]`);

  yield* askFileDelete(PRIVATE_CDN_LINKS_DRIVE, [filepath]);
}
