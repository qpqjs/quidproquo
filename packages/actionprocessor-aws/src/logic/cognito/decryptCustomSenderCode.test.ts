import { beforeEach, describe, expect, it, vi } from 'vitest';

import { decryptCustomSenderCode } from './decryptCustomSenderCode';

const { decryptMock, keyringMock } = vi.hoisted(() => ({ decryptMock: vi.fn(), keyringMock: vi.fn() }));

vi.mock('@aws-crypto/decrypt-node', () => ({ buildDecrypt: () => ({ decrypt: decryptMock }) }));
vi.mock('@aws-crypto/kms-keyring-node', () => ({
  KmsKeyringNode: class {
    constructor(input: unknown) {
      keyringMock(input);
    }
  },
}));

const KEY_ARN = 'arn:aws:kms:us-east-1:111111111111:key/abc';

describe('decryptCustomSenderCode', () => {
  beforeEach(() => {
    decryptMock.mockReset();
    keyringMock.mockReset();
  });

  it('decrypts the base64 message with the sender key and returns the code as text', async () => {
    decryptMock.mockResolvedValue({ plaintext: Buffer.from('123456', 'utf-8') });
    const encrypted = Buffer.from('ciphertext').toString('base64');

    const code = await decryptCustomSenderCode(KEY_ARN, encrypted);

    expect(code).toBe('123456');
    expect(keyringMock).toHaveBeenCalledWith({ keyIds: [KEY_ARN] });
    expect(decryptMock.mock.calls[0]?.[1]).toEqual(Buffer.from('ciphertext'));
  });

  it('lets a decrypt failure reach the caller', async () => {
    decryptMock.mockRejectedValue(new Error('not allowed to use the key'));

    await expect(decryptCustomSenderCode(KEY_ARN, 'AAAA')).rejects.toThrow('not allowed to use the key');
  });
});
