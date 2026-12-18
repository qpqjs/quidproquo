import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { signWithKey } from '../kms/signWithKey';
import { generateCloudFrontSignedUrl } from './generateCloudFrontSignedUrl';

vi.mock('../kms/signWithKey', () => ({ signWithKey: vi.fn() }));

describe('generateCloudFrontSignedUrl', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T00:00:00Z'));
    // Bytes whose base64 holds every character CloudFront swaps: + / =
    vi.mocked(signWithKey).mockResolvedValue(Buffer.from([0xfb, 0xff, 0xbf, 0xfe]));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('signs a canned policy with KMS and adds the CloudFront query', async () => {
    const url = await generateCloudFrontSignedUrl('https://files.example.com/download/a.txt', 'K123', 'alias/key', 'us-test-1', 60_000);
    const expires = Math.floor(Date.parse('2026-12-18T00:01:00Z') / 1000);

    expect(url).toBe(`https://files.example.com/download/a.txt?Expires=${expires}&Signature=-~-~~g__&Key-Pair-Id=K123&Hash-Algorithm=SHA256`);
    expect(signWithKey).toHaveBeenCalledWith(
      'alias/key',
      Buffer.from(
        `{"Statement":[{"Resource":"https://files.example.com/download/a.txt","Condition":{"DateLessThan":{"AWS:EpochTime":${expires}}}}]}`,
      ),
      'us-test-1',
    );
  });

  it('keeps a query the url already has, under the signature', async () => {
    const url = await generateCloudFrontSignedUrl('https://files.example.com/download/a.txt?x=1', 'K123', 'alias/key', 'us-test-1', 1000);

    expect(url.startsWith('https://files.example.com/download/a.txt?x=1&Expires=')).toBe(true);
  });
});
