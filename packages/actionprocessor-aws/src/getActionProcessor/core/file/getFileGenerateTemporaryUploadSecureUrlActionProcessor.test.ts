import { defineAwsServiceAccountInfo } from '@qpqjs/config-aws';
import { ErrorTypeEnum, FileActionType } from '@qpqjs/core';
import { buildTestQpqConfig, invokeProcessor } from '@qpqjs/testing';
import { defineWebEntry, PrivateCDNStorageDriveLinkDoor } from '@qpqjs/webserver';

import { describe, expect, it, vi } from 'vitest';

import { generatePrivateCDNStorageDriveLink } from '../../../logic/cloudFront/generatePrivateCDNStorageDriveLink';
import { generatePresignedUploadUrl } from '../../../logic/s3/generatePresignedUploadUrl';
import { getFileGenerateTemporaryUploadSecureUrlActionProcessor } from './getFileGenerateTemporaryUploadSecureUrlActionProcessor';

vi.mock('./utils', () => ({ resolveStorageDriveBucketName: vi.fn(() => 'bucket-x') }));
vi.mock('../../../logic/s3/generatePresignedUploadUrl', () => ({ generatePresignedUploadUrl: vi.fn() }));
vi.mock('../../../logic/cloudFront/generatePrivateCDNStorageDriveLink', () => ({ generatePrivateCDNStorageDriveLink: vi.fn() }));

const session = { correlation: 'corr-1' };

const invoke = async (payload: { drive: string; filepath: string; expirationMs: number; contentType?: string; contentDisposition?: string }) => {
  const processor = (
    await getFileGenerateTemporaryUploadSecureUrlActionProcessor(
      buildTestQpqConfig([defineAwsServiceAccountInfo('123456789012', 'us-test-1')]),
      null as any,
    )
  )[FileActionType.GenerateTemporaryUploadSecureUrl];
  return invokeProcessor(processor!, payload, { session });
};

describe('getProcessFileGenerateTemporaryUploadSecureUrl', () => {
  it('returns the presigned upload url with the session correlation', async () => {
    vi.mocked(generatePresignedUploadUrl).mockResolvedValue('https://upload');

    const [result] = await invoke({
      drive: 'assets',
      filepath: 'a.txt',
      expirationMs: 1000,
      contentType: 'text/plain',
      contentDisposition: 'attachment; filename="a.txt"',
    });

    expect(result).toBe('https://upload');
    expect(generatePresignedUploadUrl).toHaveBeenCalledWith(
      'bucket-x',
      'a.txt',
      'us-test-1',
      1000,
      'corr-1',
      'text/plain',
      'attachment; filename="a.txt"',
    );
  });

  it('maps a thrown error to a generic error', async () => {
    vi.mocked(generatePresignedUploadUrl).mockRejectedValue(new Error('nope'));

    const [, error] = await invoke({ drive: 'assets', filepath: 'a.txt', expirationMs: 1000 });

    expect(error?.errorType).toBe(ErrorTypeEnum.GenericError);
  });
});

describe('getProcessFileGenerateTemporaryUploadSecureUrl behind a private CDN web entry', () => {
  it('hands out a CDN upload link instead of an S3 one', async () => {
    const webEntry = defineWebEntry('files', {
      domain: { onRootDomain: true, subDomainName: 'files' },
      storageDrive: { sourceStorageDrive: 'assets', autoUpload: false },
      privateCDNForStorageDriveLinks: true,
    });
    vi.mocked(generatePrivateCDNStorageDriveLink).mockResolvedValue('https://cdn-upload');
    vi.mocked(generatePresignedUploadUrl).mockClear();
    const processor = (
      await getFileGenerateTemporaryUploadSecureUrlActionProcessor(
        buildTestQpqConfig([defineAwsServiceAccountInfo('123456789012', 'us-test-1'), webEntry]),
        null as any,
      )
    )[FileActionType.GenerateTemporaryUploadSecureUrl];

    const [result] = await invokeProcessor(processor!, { drive: 'assets', filepath: 'a.txt', expirationMs: 1000, contentType: 'text/plain' });

    expect(result).toBe('https://cdn-upload');
    expect(generatePresignedUploadUrl).not.toHaveBeenCalled();
    expect(generatePrivateCDNStorageDriveLink).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'files' }),
      expect.anything(),
      'us-test-1',
      PrivateCDNStorageDriveLinkDoor.Upload,
      'a.txt',
      1000,
    );
  });
});
