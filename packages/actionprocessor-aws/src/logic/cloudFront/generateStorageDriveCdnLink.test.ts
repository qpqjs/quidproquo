import { StorageDriveCdnLinkDoor } from '@qpqjs/config-aws';
import { buildTestQpqConfig } from '@qpqjs/testing';
import { defineStorageDriveCdn } from '@qpqjs/webserver';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getParameter } from '../parametersManager/getParameter';
import { generateCloudFrontSignedUrl } from './generateCloudFrontSignedUrl';
import { generateStorageDriveCdnLink } from './generateStorageDriveCdnLink';

vi.mock('../parametersManager/getParameter', () => ({ getParameter: vi.fn() }));
vi.mock('./generateCloudFrontSignedUrl', () => ({ generateCloudFrontSignedUrl: vi.fn(async (url: string) => `${url}#signed`) }));

const cdn = defineStorageDriveCdn('uploads', { domain: { onRootDomain: true, subDomainName: 'files' } });

describe('generateStorageDriveCdnLink', () => {
  beforeEach(() => {
    vi.mocked(getParameter).mockResolvedValue(JSON.stringify({ domain: 'files.example.com', keyPairId: 'K123' }));
    vi.mocked(generateCloudFrontSignedUrl).mockClear();
  });

  it('points a download at the entry through the download door, key segments encoded', async () => {
    const url = await generateStorageDriveCdnLink(
      cdn,
      buildTestQpqConfig([cdn]),
      'us-test-1',
      StorageDriveCdnLinkDoor.Download,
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
      expect.stringMatching(/^alias\/.*uploads.*cdnkey$/),
      'us-test-1',
      60_000,
    );
  });

  it('signs a link a browser sends unchanged, whatever the download name and the key hold', async () => {
    const url = await generateStorageDriveCdnLink(
      cdn,
      buildTestQpqConfig([cdn]),
      'us-test-1',
      StorageDriveCdnLinkDoor.Download,
      "chats/it's (1)!*.pdf",
      60_000,
      { 'response-content-disposition': `attachment; filename="Bank (4).pdf"; filename*=UTF-8''Bank%20%284%29.pdf` },
    );

    const signedUrl = vi.mocked(generateCloudFrontSignedUrl).mock.calls[0]![0];

    expect(url).toBe(`${signedUrl}#signed`);
    expect(signedUrl).not.toMatch(/[!'()*]/);
    expect(new URL(signedUrl).href).toBe(signedUrl);
    expect(new URL(signedUrl).searchParams.get('response-content-disposition')).toBe(
      `attachment; filename="Bank (4).pdf"; filename*=UTF-8''Bank%20%284%29.pdf`,
    );
  });

  it('points an upload through the upload door with no query', async () => {
    const url = await generateStorageDriveCdnLink(cdn, buildTestQpqConfig([cdn]), 'us-test-1', StorageDriveCdnLinkDoor.Upload, 'a.txt', 1000);

    expect(url).toBe('https://files.example.com/upload/a.txt#signed');
  });
});
