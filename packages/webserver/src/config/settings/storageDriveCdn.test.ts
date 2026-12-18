import { describe, expect, it } from 'vitest';

import { QPQWebServerConfigSettingType } from '../QPQConfig';
import { defineStorageDriveCdn } from './storageDriveCdn';

describe('defineStorageDriveCdn', () => {
  it('keys the setting on the drive and keeps its host', () => {
    expect(defineStorageDriveCdn('files', { domain: { subDomainName: 'files', onRootDomain: true } })).toEqual({
      configSettingType: QPQWebServerConfigSettingType.StorageDriveCdn,
      uniqueKey: 'files',
      storageDriveName: 'files',
      domain: { subDomainName: 'files', onRootDomain: true },
      deprecated: false,
    });
  });
});
