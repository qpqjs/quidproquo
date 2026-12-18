import { defineAwsServiceAccountInfo, StorageDriveCdnLinkDoor } from '@qpqjs/config-aws';
import { askFileGenerateTemporarySecureUrl, ErrorTypeEnum, FileActionType } from '@qpqjs/core';
import { buildTestQpqConfig, invokeProcessor } from '@qpqjs/testing';
import { defineStorageDriveCdn } from '@qpqjs/webserver';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { generateStorageDriveCdnLink } from '../../../logic/cloudFront/generateStorageDriveCdnLink';
import { generatePresignedUrl } from '../../../logic/s3/generatePresignedUrl';
import { getFileGenerateTemporarySecureUrlActionProcessor } from './getFileGenerateTemporarySecureUrlActionProcessor';

vi.mock('./utils', () => ({ resolveStorageDriveBucketName: vi.fn(() => 'bucket-x') }));
vi.mock('../../../logic/s3/generatePresignedUrl', () => ({ generatePresignedUrl: vi.fn() }));
vi.mock('../../../logic/cloudFront/generateStorageDriveCdnLink', () => ({ generateStorageDriveCdnLink: vi.fn() }));

const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

const invoke = async (payload: { drive: string; filepath: string; expirationMs: number; cacheControl?: string }) => {
  const processor = (
    await getFileGenerateTemporarySecureUrlActionProcessor(
      buildTestQpqConfig([defineAwsServiceAccountInfo('123456789012', 'us-test-1')]),
      null as any,
    )
  )[FileActionType.GenerateTemporarySecureUrl];
  return invokeProcessor(processor!, payload);
};

describe('getProcessFileGenerateTemporarySecureUrl', () => {
  beforeEach(() => {
    vi.mocked(generatePresignedUrl).mockClear();
  });

  it('returns the presigned url', async () => {
    vi.mocked(generatePresignedUrl).mockResolvedValue('https://signed');

    const [result] = await invoke({ drive: 'assets', filepath: 'a.txt', expirationMs: 1000 });

    expect(result).toBe('https://signed');
    expect(generatePresignedUrl).toHaveBeenCalledWith('bucket-x', 'a.txt', 'us-test-1', 1000, undefined, undefined);
  });

  it('presigns the link to answer with the requested Cache-Control', async () => {
    vi.mocked(generatePresignedUrl).mockResolvedValue('https://signed');

    await invoke({ drive: 'assets', filepath: 'a.txt', expirationMs: 1000, cacheControl: 'no-store' });

    expect(generatePresignedUrl).toHaveBeenCalledWith('bucket-x', 'a.txt', 'us-test-1', 1000, undefined, 'no-store');
  });

  it('rejects an expiration over the 7 day maximum', async () => {
    const [, error] = await invoke({ drive: 'assets', filepath: 'a.txt', expirationMs: sevenDaysMs + 1 });

    expect(error?.errorType).toBe(askFileGenerateTemporarySecureUrl.errorType.ExpirationTooLong);
    expect(generatePresignedUrl).not.toHaveBeenCalled();
  });

  it('maps a thrown error to a generic error', async () => {
    vi.mocked(generatePresignedUrl).mockRejectedValue(new Error('nope'));

    const [, error] = await invoke({ drive: 'assets', filepath: 'a.txt', expirationMs: 1000 });

    expect(error?.errorType).toBe(ErrorTypeEnum.GenericError);
  });
});

describe('getProcessFileGenerateTemporarySecureUrl behind a storage drive CDN', () => {
  const cdn = defineStorageDriveCdn('assets', { domain: { onRootDomain: true, subDomainName: 'files' } });

  it('hands out a CDN download link instead of an S3 one', async () => {
    vi.mocked(generateStorageDriveCdnLink).mockResolvedValue('https://cdn-signed');
    vi.mocked(generatePresignedUrl).mockClear();
    const processor = (
      await getFileGenerateTemporarySecureUrlActionProcessor(
        buildTestQpqConfig([defineAwsServiceAccountInfo('123456789012', 'us-test-1'), cdn]),
        null as any,
      )
    )[FileActionType.GenerateTemporarySecureUrl];

    const [result] = await invokeProcessor(processor!, { drive: 'assets', filepath: 'a.txt', expirationMs: 1000, cacheControl: 'no-store' });

    expect(result).toBe('https://cdn-signed');
    expect(generatePresignedUrl).not.toHaveBeenCalled();
    expect(generateStorageDriveCdnLink).toHaveBeenCalledWith(cdn, expect.anything(), 'us-test-1', StorageDriveCdnLinkDoor.Download, 'a.txt', 1000, {
      'response-content-disposition': undefined,
      'response-cache-control': 'no-store',
    });
  });
});
