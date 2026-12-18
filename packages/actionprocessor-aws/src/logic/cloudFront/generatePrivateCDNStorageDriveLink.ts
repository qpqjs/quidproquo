import { awsNamingUtils, PrivateCDNStorageDriveLinkDoor } from '@qpqjs/config-aws';
import { QPQConfig } from '@qpqjs/core';
import { WebEntryQPQWebServerConfigSetting } from '@qpqjs/webserver';

import { getParameter } from '../parametersManager/getParameter';
import { generateCloudFrontSignedUrl } from './generateCloudFrontSignedUrl';

/** What a private CDN web entry's web stack publishes for its links: the host to point at and the key pair to name. */
type PrivateCDNStorageDriveLinksParameter = {
  domain: string;
  keyPairId: string;
};

/** Encodes each segment of an object key for a URL path, keeping the slashes between them. */
const encodeObjectKeyPath = (objectKey: string): string => objectKey.split('/').map(encodeURIComponent).join('/');

/**
 * A signed link to one object of a storage drive through the drive's private CDN web entry: `/download/<key>` to read
 * it or `/upload/<key>` to write it. S3 response overrides (`response-content-disposition` and the like) go on the
 * query string, under the signature.
 */
export const generatePrivateCDNStorageDriveLink = async (
  webEntry: WebEntryQPQWebServerConfigSetting,
  qpqConfig: QPQConfig,
  region: string,
  door: PrivateCDNStorageDriveLinkDoor,
  objectKey: string,
  expirationMs: number,
  query: Record<string, string | undefined> = {},
): Promise<string> => {
  const parameter = await getParameter(awsNamingUtils.getPrivateCDNStorageDriveLinksSsmParameterName(webEntry.name, qpqConfig), region);
  const { domain, keyPairId } = JSON.parse(parameter) as PrivateCDNStorageDriveLinksParameter;

  const queryString = Object.entries(query)
    .filter((entry): entry is [string, string] => entry[1] !== undefined)
    .map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`)
    .join('&');
  const url = `https://${domain}/${door}/${encodeObjectKeyPath(objectKey)}${queryString ? `?${queryString}` : ''}`;

  return generateCloudFrontSignedUrl(
    url,
    keyPairId,
    awsNamingUtils.getPrivateCDNStorageDriveLinksKeyAlias(webEntry.name, qpqConfig),
    region,
    expirationMs,
  );
};
