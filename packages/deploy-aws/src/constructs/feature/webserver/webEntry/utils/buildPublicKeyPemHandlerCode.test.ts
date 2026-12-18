import { describe, expect, it, vi } from 'vitest';

import { buildPublicKeyPemHandlerCode } from './buildPublicKeyPemHandlerCode';

/** Loads the handler source with a stand-in KMS client that answers GetPublicKey with the given bytes. */
const loadHandler = (send: (command: unknown) => Promise<unknown>) => {
  class GetPublicKeyCommand {
    constructor(public input: unknown) {}
  }
  class KMSClient {
    send = send;
  }
  const fakeRequire = () => ({ KMSClient, GetPublicKeyCommand });
  const moduleObject = { exports: {} as { handler: (event: unknown) => Promise<unknown> } };
  new Function('require', 'exports', 'module', buildPublicKeyPemHandlerCode())(fakeRequire, moduleObject.exports, moduleObject);
  return moduleObject.exports.handler;
};

describe('buildPublicKeyPemHandlerCode', () => {
  it('does nothing on delete and answers straight away', async () => {
    const send = vi.fn();
    const handler = loadHandler(send);

    await expect(handler({ RequestType: 'Delete', PhysicalResourceId: 'key-1' })).resolves.toEqual({ PhysicalResourceId: 'key-1' });
    expect(send).not.toHaveBeenCalled();
  });

  it('returns the public key as PEM on create', async () => {
    const bytes = Buffer.alloc(100, 7);
    const handler = loadHandler(async () => ({ PublicKey: bytes }));

    const result = (await handler({ RequestType: 'Create', ResourceProperties: { KeyId: 'arn:key' } })) as {
      PhysicalResourceId: string;
      Data: { PublicKeyPem: string };
    };

    const base64 = bytes.toString('base64');
    expect(result.PhysicalResourceId).toBe('arn:key');
    expect(result.Data.PublicKeyPem).toBe(
      `-----BEGIN PUBLIC KEY-----\n${base64.slice(0, 64)}\n${base64.slice(64, 128)}\n${base64.slice(128)}\n-----END PUBLIC KEY-----\n`,
    );
  });
});
