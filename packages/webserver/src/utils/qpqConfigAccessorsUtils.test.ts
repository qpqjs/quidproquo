import { buildTestQpqConfig } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { CacheSettings } from '../config/QPQConfig';
import { defineApi } from '../config/settings/api';
import { defineApiKey } from '../config/settings/apiKey';
import { defineCache } from '../config/settings/cache';
import { defineCertificate } from '../config/settings/certificate';
import { defineDefaultRouteOptions } from '../config/settings/defaultRouteOptions';
import { defineDns } from '../config/settings/dns';
import { defineFileUploadSettings } from '../config/settings/fileUploadSettings';
import { defineRoute } from '../config/settings/route';
import { defineSeo } from '../config/settings/seo';
import { defineServiceFunction } from '../config/settings/serviceFunction';
import { defineSubdomainRedirect } from '../config/settings/subdomainRedirect';
import { defineWebEntry, WebDomainOptions } from '../config/settings/webEntry';
import { defineWebsocket } from '../config/settings/websocket';
import {
  defaultFileUploadSettings,
  getAllApiKeyConfigs,
  getAllOwnedCertificateConfigs,
  getAllRoutes,
  getAllSeo,
  getAllServiceFunctions,
  getAllSrcEntries,
  getDefaultRouteSettings,
  getDomainProxyConfigs,
  getFileUploadSettings,
  getOwnedServiceFunctions,
  getPrivateCDNWebEntryForStorageDrive,
  getPrivateCDNWebEntryProblem,
  getSubdomainRedirects,
  getWebEntry,
  getWebEntryConfigs,
  isStorageDriveWebEntryOrigin,
} from './qpqConfigAccessorsUtils';

const cacheSettings: CacheSettings = { minTTLInSeconds: 1, maxTTLInSeconds: 100, defaultTTLInSeconds: 10, mustRevalidate: false };
const webDomain: WebDomainOptions = { onRootDomain: true };

describe('config setting selectors', () => {
  it('reads routes, api keys, seo, service functions and apis', () => {
    const config = buildTestQpqConfig([
      defineRoute('GET', '/orders', '/src/orders::get'),
      defineApiKey('primary'),
      defineSeo('/home', '/src/seo::home'),
      defineServiceFunction('/src/fn::charge'),
      defineApi('orders'),
    ]);

    expect(getAllRoutes(config)).toHaveLength(1);
    expect(getAllApiKeyConfigs(config)).toHaveLength(1);
    expect(getAllSeo(config)).toHaveLength(1);
    expect(getAllServiceFunctions(config)).toHaveLength(1);
  });

  it('collects every buildable src entry', () => {
    const config = buildTestQpqConfig([
      defineRoute('GET', '/orders', '/src/orders::get'),
      defineSeo('/home', '/src/seo::home'),
      defineServiceFunction('/src/fn::charge'),
      defineWebsocket('api', { onConnect: '/src/ws::onConnect' }, { owner: { module: 'test-module' } }),
    ]);

    expect(getAllSrcEntries(config)).toEqual(['/src/orders::get', '/src/seo::home', '/src/fn::charge', '/src/ws::onConnect']);
  });
});

describe('getWebEntry', () => {
  it('returns the build path', () => {
    const config = buildTestQpqConfig([defineWebEntry('site', { domain: webDomain, buildPath: './dist' })]);
    expect(getWebEntry(config)).toBe('./dist');
  });

  it('throws when no web entry build path is configured', () => {
    expect(() => getWebEntry(buildTestQpqConfig())).toThrow('please use defineWebEntry');
  });
});

describe('isStorageDriveWebEntryOrigin', () => {
  it('is true when a web entry sources its assets from the drive', () => {
    const config = buildTestQpqConfig([
      defineWebEntry('site', { domain: webDomain, storageDrive: { sourceStorageDrive: 'uploads', autoUpload: false } }),
    ]);
    expect(isStorageDriveWebEntryOrigin(config, 'uploads')).toBe(true);
  });

  it('is false for drives no web entry consumes', () => {
    const config = buildTestQpqConfig([
      defineWebEntry('site', { domain: webDomain, storageDrive: { sourceStorageDrive: 'other', autoUpload: false } }),
    ]);
    expect(isStorageDriveWebEntryOrigin(config, 'uploads')).toBe(false);
  });

  it('is false when web entries own their bucket (no sourceStorageDrive)', () => {
    const config = buildTestQpqConfig([defineWebEntry('site', { domain: webDomain })]);
    expect(isStorageDriveWebEntryOrigin(config, 'uploads')).toBe(false);
  });

  it('is false when the service has no web entries at all', () => {
    expect(isStorageDriveWebEntryOrigin(buildTestQpqConfig(), 'uploads')).toBe(false);
  });
});

describe('getFileUploadSettings', () => {
  it('returns the defaults when no setting is declared', () => {
    const config = buildTestQpqConfig();
    expect(getFileUploadSettings(config)).toEqual(defaultFileUploadSettings);
  });

  it('merges declared overrides over the defaults', () => {
    const config = buildTestQpqConfig([defineFileUploadSettings({ maxFileCount: 2, allowedMimeTypes: ['image/*'] })]);

    expect(getFileUploadSettings(config)).toEqual({
      ...defaultFileUploadSettings,
      maxFileCount: 2,
      allowedMimeTypes: ['image/*'],
    });
  });

  it('ignores explicitly undefined overrides', () => {
    const config = buildTestQpqConfig([defineFileUploadSettings({ maxFileSizeBytes: undefined, maxFieldCount: 7 })]);

    expect(getFileUploadSettings(config)).toEqual({
      ...defaultFileUploadSettings,
      maxFieldCount: 7,
    });
  });
});

describe('getDefaultRouteSettings', () => {
  it('returns the configured default route settings', () => {
    const config = buildTestQpqConfig([defineDefaultRouteOptions('default', {})]);
    expect(getDefaultRouteSettings(config)).toHaveLength(1);
  });
});

describe('certificate ownership selectors', () => {
  it('does not throw building a certificate config', () => {
    const config = buildTestQpqConfig([defineCertificate(true, 'example.com')]);
    expect(getAllOwnedCertificateConfigs(config)).toHaveLength(1);
  });
});

describe('getAllSeo with subdomain redirects present', () => {
  it('ignores unrelated settings', () => {
    const config = buildTestQpqConfig([defineSubdomainRedirect('www', './build', 'https://example.com')]);
    expect(getAllSeo(config)).toEqual([]);
  });
});

describe('list and ownership selectors', () => {
  const config = buildTestQpqConfig([
    defineDns('example.com'),
    defineSubdomainRedirect('www', './build', 'https://example.com'),
    defineWebEntry('site', { domain: webDomain, buildPath: './dist' }),
    defineCache('cdn', cacheSettings, { owner: { module: 'test-module', cacheName: 'cdn' } }),
    defineCertificate(true, 'example.com'),
    defineServiceFunction('/src/fn::charge', { owner: { module: 'test-module', functionName: 'charge' } }),
    defineWebsocket('api', {}, { owner: { module: 'test-module' } }),
  ]);

  it('returns each list selector', () => {
    expect(getWebEntryConfigs(config)).toHaveLength(1);
    expect(getDomainProxyConfigs(config)).toEqual([]);
    expect(getSubdomainRedirects(config)).toHaveLength(1);
  });

  it('returns owned resources for the deploying module', () => {
    expect(getOwnedServiceFunctions(config)).toHaveLength(1);
    expect(getAllOwnedCertificateConfigs(config)).toHaveLength(1);
  });
});

describe('getPrivateCDNWebEntryForStorageDrive', () => {
  const privateEntry = (name: string, drive: string) =>
    defineWebEntry(name, {
      domain: webDomain,
      storageDrive: { sourceStorageDrive: drive, autoUpload: false },
      privateCDNForStorageDriveLinks: true,
    });

  it('finds the private entry fronting the drive', () => {
    const config = buildTestQpqConfig([
      defineWebEntry('site', { domain: webDomain, storageDrive: { sourceStorageDrive: 'uploads', autoUpload: false } }),
      privateEntry('files', 'uploads'),
    ]);

    expect(getPrivateCDNWebEntryForStorageDrive(config, 'uploads')?.name).toBe('files');
  });

  it('is undefined when only a public entry fronts the drive', () => {
    const config = buildTestQpqConfig([
      defineWebEntry('site', { domain: webDomain, storageDrive: { sourceStorageDrive: 'uploads', autoUpload: false } }),
    ]);

    expect(getPrivateCDNWebEntryForStorageDrive(config, 'uploads')).toBeUndefined();
  });

  it('refuses two private entries for one drive', () => {
    const config = buildTestQpqConfig([privateEntry('a', 'uploads'), privateEntry('b', 'uploads')]);

    expect(() => getPrivateCDNWebEntryForStorageDrive(config, 'uploads')).toThrow(/more than one/);
  });
});

describe('getPrivateCDNWebEntryProblem', () => {
  it('accepts a private entry that only fronts a drive', () => {
    const webEntry = defineWebEntry('files', {
      domain: webDomain,
      storageDrive: { sourceStorageDrive: 'uploads', autoUpload: false },
      privateCDNForStorageDriveLinks: true,
    });

    expect(getPrivateCDNWebEntryProblem(webEntry)).toBeNull();
  });

  it('needs a source drive', () => {
    const webEntry = defineWebEntry('files', { domain: webDomain, storageDrive: { autoUpload: false }, privateCDNForStorageDriveLinks: true });

    expect(getPrivateCDNWebEntryProblem(webEntry)).toMatch(/sourceStorageDrive/);
  });

  it('refuses publishing options', () => {
    const webEntry = defineWebEntry('files', {
      domain: webDomain,
      buildPath: './dist',
      storageDrive: { sourceStorageDrive: 'uploads', autoUpload: true },
      privateCDNForStorageDriveLinks: true,
    });

    expect(getPrivateCDNWebEntryProblem(webEntry)).toMatch(/cannot be combined/);
  });

  it('ignores entries without the option', () => {
    expect(getPrivateCDNWebEntryProblem(defineWebEntry('site', { domain: webDomain }))).toBeNull();
  });
});
