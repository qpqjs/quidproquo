import { PrivateCDNStorageDriveLinkDoor } from '@qpqjs/config-aws';
import { buildTestQpqConfig } from '@qpqjs/testing';
import { defineWebEntry } from '@qpqjs/webserver';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getParameter } from '../parametersManager/getParameter';
import { generateCloudFrontSignedUrl } from './generateCloudFrontSignedUrl';
import { generatePrivateCDNStorageDriveLink } from './generatePrivateCDNStorageDriveLink';

vi.mock('../parametersManager/getParameter', () => ({ getParameter: vi.fn() }));
vi.mock('./generateCloudFrontSignedUrl', () => ({ generateCloudFrontSignedUrl: vi.fn(async (url: string) => `${url}#signed`) }));

const webEntry = defineWebEntry('files', {
  domain: { onRootDomain: true, subDomainName: 'files' },
  storageDrive: { sourceStorageDrive: 'uploads', autoUpload: false },
  privateCDNForStorageDriveLinks: true,
});

describe('generatePrivateCDNStorageDriveLink', () => {
  beforeEach(() => {
    vi.mocked(getParameter).mockResolvedValue(JSON.stringify({ domain: 'files.example.com', keyPairId: 'K123' }));
    vi.mocked(generateCloudFrontSignedUrl).mockClear();
  });

  it('points a download at the entry through the download door, key segments encoded', async () => {
    const url = await generatePrivateCDNStorageDriveLink(
      webEntry,
      buildTestQpqConfig([webEntry]),
      'us-test-1',
      PrivateCDNStorageDriveLinkDoor.Download,
      'chats/a b/file#1.pdf',
      60_000,
      { 'response-content-disposition': 'attachment; filename="x.pdf"', 'response-cache-control': undefined },
    );

    expect(url).toBe(
      'https://files.example.com/download/chats/a%20b/file%231.pdf?response-content-disposition=attachment%3B%20filename%3D%22x.pdf%22#signed',
    );
    expect(generateCloudFrontSignedUrl).toHaveBeenCalledWith(
      expect.any(String),
      'K123',
      expect.stringMatching(/^alias\/.*files.*cdnkey$/),
      'us-test-1',
      60_000,
    );
  });

  it('points an upload through the upload door with no query', async () => {
    const url = await generatePrivateCDNStorageDriveLink(
      webEntry,
      buildTestQpqConfig([webEntry]),
      'us-test-1',
      PrivateCDNStorageDriveLinkDoor.Upload,
      'a.txt',
      1000,
    );

    expect(url).toBe('https://files.example.com/upload/a.txt#signed');
  });
});
