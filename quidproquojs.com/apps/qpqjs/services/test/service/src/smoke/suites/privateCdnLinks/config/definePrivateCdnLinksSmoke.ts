import { defineStorageDrive, defineStorageDriveCdn, QPQConfig } from 'quidproquo';

import { PRIVATE_CDN_LINKS_DRIVE } from '../constants/PRIVATE_CDN_LINKS_DRIVE';
import { PRIVATE_CDN_LINKS_SUBDOMAIN } from '../constants/PRIVATE_CDN_LINKS_SUBDOMAIN';

/**
 * A storage drive served through a private CDN on `secure-files.<root domain>`. The drive's temporary link actions
 * hand out signed links to the CDN: `/upload/...` to write a file, `/download/...` to read it.
 */
export const definePrivateCdnLinksSmoke = (): QPQConfig => [
  defineStorageDrive(PRIVATE_CDN_LINKS_DRIVE),
  defineStorageDriveCdn(PRIVATE_CDN_LINKS_DRIVE, {
    domain: { subDomainName: PRIVATE_CDN_LINKS_SUBDOMAIN, onRootDomain: true },
  }),
];
