import { buildTestQpqConfig } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { defineStorageDriveCdn } from '../../config/settings/storageDriveCdn';
import { getStorageDriveCdnByName, getStorageDriveCdnConfigs } from './getStorageDriveCdnByName';

describe('getStorageDriveCdnByName', () => {
  const cdn = defineStorageDriveCdn('files', { domain: { subDomainName: 'files', onRootDomain: true } });
  const qpqConfig = buildTestQpqConfig([cdn]);

  it("finds a drive's CDN", () => {
    expect(getStorageDriveCdnByName(qpqConfig, 'files')).toEqual(cdn);
    expect(getStorageDriveCdnConfigs(qpqConfig)).toEqual([cdn]);
  });

  it('is null for a drive with no CDN', () => {
    expect(getStorageDriveCdnByName(qpqConfig, 'other')).toBeNull();
  });
});
