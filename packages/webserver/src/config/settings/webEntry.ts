import { QPQConfigAdvancedSettings, QPQConfigSetting } from '@qpqjs/core';

import { QPQWebServerConfigSettingType } from '../QPQConfig';
import { ResponseSecurityHeaders } from '../types/ResponseSecurityHeaders';

/**
 * The first path segment of a private CDN web entry's links (`privateCDNForStorageDriveLinks`): which door a link
 * goes through. The segment is stripped before the request reaches the bucket, so it is never part of a file's key.
 * Values are in every link handed out, so a member's value must never change.
 */
export enum PrivateCDNStorageDriveLinkDoor {
  /** Reads a file: GET and HEAD. */
  Download = 'download',
  /** Writes a file: PUT. */
  Upload = 'upload',
}

export type WebDomainOptions = {
  subDomainName?: string;
  onRootDomain: boolean;
};

export type StorageDriveOptions = {
  sourceStorageDrive?: string;
  autoUpload: boolean;

  /**
   * Serve the owning service's built views bundle from this entry: `qpq go`
   * copies the service's views dist to the root of `sourceStorageDrive` (as
   * well as its usual prefix in the shared federated views bucket). Makes the
   * service a standalone host on its own domain, the way shell is the root site.
   */
  syncServiceViews?: boolean;
};

export type QPQConfigAdvancedWebEntrySettings = {
  buildPath?: string;

  storageDrive?: StorageDriveOptions;

  domain: WebDomainOptions;

  cacheSettingsName?: string;
  indexRoot?: string;
  ignoreCache?: string[];

  compressFiles?: boolean;

  /**
   * Serve pages without `.html` in their address: `/items` reads `items.html`, `/items/` reads `items/index.html`,
   * and an address with `.html` redirects to the one without. For static sites; leave off for a single page app.
   */
  cleanUrls?: boolean;

  /**
   * The page (relative to the build, like `indexRoot`) sent with a 404 status for an address that has no file.
   * Leave undefined to answer it with the root page and a 200, which lets a single page app route it.
   */
  notFoundPage?: string;

  securityHeaders?: ResponseSecurityHeaders;

  /**
   * Browser origins allowed to cross-origin `fetch` this web entry's (public,
   * static) assets. Leave undefined to scope to this service's own domain
   * (`https://<domain>` + `https://*.<domain>`); pass `['*']` to allow any
   * origin (e.g. serving assets as a public CDN / cross-origin fonts).
   */
  corsAllowedOrigins?: string[];

  /**
   * Turns this entry into a private CDN that hands out short-lived signed links to its
   * `storageDrive.sourceStorageDrive`. Nothing is served without a valid signature: files are read
   * through `/download/<key>` and written through `/upload/<key>`, and the drive's temporary link
   * actions return links to this entry instead of to the bucket. Needs `sourceStorageDrive`, and
   * cannot be combined with `autoUpload`, `buildPath` or `syncServiceViews`. Defaults to false.
   */
  privateCDNForStorageDriveLinks?: boolean;
} & QPQConfigAdvancedSettings;

export type WebEntryQPQWebServerConfigSetting = {
  name: string;
  indexRoot: string;

  storageDrive: StorageDriveOptions;
  domain: WebDomainOptions;

  buildPath?: string;
  cacheSettingsName?: string;
  ignoreCache: string[];

  compressFiles: boolean;

  cleanUrls: boolean;
  notFoundPage?: string;

  securityHeaders?: ResponseSecurityHeaders;

  corsAllowedOrigins?: string[];

  /** See {@link QPQConfigAdvancedWebEntrySettings.privateCDNForStorageDriveLinks}. */
  privateCDNForStorageDriveLinks: boolean;
} & QPQConfigSetting;

export const defineWebEntry = (name: string, options: QPQConfigAdvancedWebEntrySettings): WebEntryQPQWebServerConfigSetting => ({
  configSettingType: QPQWebServerConfigSettingType.WebEntry,
  uniqueKey: name,

  name,
  indexRoot: options?.indexRoot ?? 'index.html',

  storageDrive: options?.storageDrive ?? {
    autoUpload: true,
  },

  domain: options.domain,

  buildPath: options?.buildPath,

  ignoreCache: options?.ignoreCache ?? [],

  compressFiles: options?.compressFiles ?? true,

  cleanUrls: options?.cleanUrls ?? false,

  notFoundPage: options?.notFoundPage,

  securityHeaders: options?.securityHeaders,

  cacheSettingsName: options?.cacheSettingsName,

  corsAllowedOrigins: options?.corsAllowedOrigins,

  privateCDNForStorageDriveLinks: options?.privateCDNForStorageDriveLinks ?? false,
});
