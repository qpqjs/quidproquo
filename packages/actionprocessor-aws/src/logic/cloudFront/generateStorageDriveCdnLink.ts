import { awsNamingUtils, StorageDriveCdnLinkDoor } from '@qpqjs/config-aws';
import { QPQConfig } from '@qpqjs/core';
import { StorageDriveCdnQPQWebServerConfigSetting } from '@qpqjs/webserver';

import { getParameter } from '../parametersManager/getParameter';
import { encodeSignedUrlComponent } from './encodeSignedUrlComponent';
import { generateCloudFrontSignedUrl } from './generateCloudFrontSignedUrl';

/** What a storage drive CDN's web stack publishes for its links: the host to point at and the key pair to name. */
type StorageDriveCdnLinksParameter = {
  domain: string;
  keyPairId: string;
};

/** Encodes each segment of an object key for a URL path, keeping the slashes between them. */
const encodeObjectKeyPath = (objectKey: string): string => objectKey.split('/').map(encodeSignedUrlComponent).join('/');

/**
 * A signed link to one object of a storage drive through the drive's CDN (`defineStorageDriveCdn`): `/download/<key>` to read
 * it or `/upload/<key>` to write it. S3 response overrides (`response-content-disposition` and the like) go on the
 * query string, under the signature. Every piece is encoded so no client rewrites it on the way: the signature covers
 * the link's exact text.
 */
export const generateStorageDriveCdnLink = async (
  storageDriveCdn: StorageDriveCdnQPQWebServerConfigSetting,
  qpqConfig: QPQConfig,
  region: string,
  door: StorageDriveCdnLinkDoor,
  objectKey: string,
  expirationMs: number,
  query: Record<string, string | undefined> = {},
): Promise<string> => {
  const parameter = await getParameter(awsNamingUtils.getStorageDriveCdnLinksSsmParameterName(storageDriveCdn.storageDriveName, qpqConfig), region);
  const { domain, keyPairId } = JSON.parse(parameter) as StorageDriveCdnLinksParameter;

  const queryString = Object.entries(query)
    .filter((entry): entry is [string, string] => entry[1] !== undefined)
    .map(([name, value]) => `${encodeSignedUrlComponent(name)}=${encodeSignedUrlComponent(value)}`)
    .join('&');
  const url = `https://${domain}/${door}/${encodeObjectKeyPath(objectKey)}${queryString ? `?${queryString}` : ''}`;

  return generateCloudFrontSignedUrl(
    url,
    keyPairId,
    awsNamingUtils.getStorageDriveCdnKeyAlias(storageDriveCdn.storageDriveName, qpqConfig),
    region,
    expirationMs,
  );
};
