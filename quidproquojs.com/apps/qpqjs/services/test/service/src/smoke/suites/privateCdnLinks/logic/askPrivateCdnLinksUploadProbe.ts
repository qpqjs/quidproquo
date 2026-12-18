import { askFileGenerateTemporaryUploadSecureUrl, askGuidNew, askNetworkRequest, AskResponse } from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { PRIVATE_CDN_LINKS_DRIVE } from '../constants/PRIVATE_CDN_LINKS_DRIVE';

/** A file written into the drive through a signed upload link, with the path and the text it holds. */
export type PrivateCdnLinksProbeFile = {
  filepath: string;
  contents: string;
};

/** Writes a new text file through a signed `/upload/...` link on the private web entry, and checks the CDN took it. */
export function* askPrivateCdnLinksUploadProbe(): AskResponse<PrivateCdnLinksProbeFile> {
  const fileId = yield* askGuidNew();
  const filepath = `smoke/${fileId}.txt`;
  const contents = `private cdn probe ${fileId}`;

  const uploadUrl = yield* askFileGenerateTemporaryUploadSecureUrl(PRIVATE_CDN_LINKS_DRIVE, filepath, 60_000, { contentType: 'text/plain' });
  yield* askSmokeAssert(uploadUrl.includes('/upload/'), `the upload link does not go through the private web entry: ${uploadUrl}`);

  const response = yield* askNetworkRequest<string, string>('PUT', uploadUrl, {
    body: contents,
    headers: { 'Content-Type': 'text/plain' },
    responseType: 'text',
  });
  yield* askSmokeAssert(response.status === 200, `the upload through the CDN returned [${response.status}]: ${response.data}`);

  return { filepath, contents };
}
