import { describe, expect, it } from 'vitest';

import { QPQWebServerConfigSettingType } from '../QPQConfig';
import { defineWebEntry, WebDomainOptions } from './webEntry';

const domain: WebDomainOptions = { onRootDomain: true };

describe('defineWebEntry', () => {
  it('applies index, storage drive, compression and cache defaults', () => {
    expect(defineWebEntry('site', { domain })).toEqual({
      configSettingType: QPQWebServerConfigSettingType.WebEntry,
      uniqueKey: 'site',
      name: 'site',
      indexRoot: 'index.html',
      storageDrive: { autoUpload: true },
      domain,
      buildPath: undefined,
      ignoreCache: [],
      compressFiles: true,
      cleanUrls: false,
      notFoundPage: undefined,
      securityHeaders: undefined,
      cacheSettingsName: undefined,
      privateCDNForStorageDriveLinks: false,
    });
  });

  it('honours overrides including compressFiles false', () => {
    const setting = defineWebEntry('site', {
      domain,
      indexRoot: 'main.html',
      buildPath: './dist',
      compressFiles: false,
      cleanUrls: true,
      notFoundPage: '404.html',
      ignoreCache: ['/api'],
      storageDrive: { autoUpload: false, sourceStorageDrive: 'assets' },
    });

    expect(setting.indexRoot).toBe('main.html');
    expect(setting.buildPath).toBe('./dist');
    expect(setting.compressFiles).toBe(false);
    expect(setting.cleanUrls).toBe(true);
    expect(setting.notFoundPage).toBe('404.html');
    expect(setting.ignoreCache).toEqual(['/api']);
    expect(setting.storageDrive).toEqual({ autoUpload: false, sourceStorageDrive: 'assets' });
  });

  it('turns on private CDN links for a storage drive when asked', () => {
    const setting = defineWebEntry('files', {
      domain,
      storageDrive: { autoUpload: false, sourceStorageDrive: 'uploads' },
      privateCDNForStorageDriveLinks: true,
    });

    expect(setting.privateCDNForStorageDriveLinks).toBe(true);
  });
});
