import { defineStorageDrive, defineWebEntry, QPQConfig } from 'quidproquo';

import { PRIVATE_CDN_LINKS_DRIVE } from '../constants/PRIVATE_CDN_LINKS_DRIVE';
import { PRIVATE_CDN_LINKS_SUBDOMAIN } from '../constants/PRIVATE_CDN_LINKS_SUBDOMAIN';

/**
 * A storage drive with a private web entry in front of it on `secure-files.<root domain>`. The drive's temporary
 * link actions hand out signed links to the entry: `/upload/...` to write a file, `/download/...` to read it.
 */
export const definePrivateCdnLinksSmoke = (): QPQConfig => [
  defineStorageDrive(PRIVATE_CDN_LINKS_DRIVE),
  defineWebEntry('private-cdn-files', {
    domain: { subDomainName: PRIVATE_CDN_LINKS_SUBDOMAIN, onRootDomain: true },
    storageDrive: { sourceStorageDrive: PRIVATE_CDN_LINKS_DRIVE, autoUpload: false },
    privateCDNForStorageDriveLinks: true,
  }),
];
