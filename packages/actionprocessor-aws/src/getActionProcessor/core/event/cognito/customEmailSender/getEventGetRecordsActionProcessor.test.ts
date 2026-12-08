import { ErrorTypeEnum, EventActionType } from '@qpqjs/core';
import { resolveEventProcessor } from '@qpqjs/testing';
import { UserDirectoryEmailKind } from '@qpqjs/webserver';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getEventGetRecordsActionProcessor } from './getEventGetRecordsActionProcessor';

const { decryptMock } = vi.hoisted(() => ({ decryptMock: vi.fn() }));

vi.mock('@aws-crypto/decrypt-node', () => ({ buildDecrypt: () => ({ decrypt: decryptMock }) }));
vi.mock('@aws-crypto/kms-keyring-node', () => ({ KmsKeyringNode: class {} }));

const KEY_ARN = 'arn:aws:kms:us-east-1:111111111111:key/abc';

const buildTriggerEvent = (triggerSource: string, request: Record<string, unknown> = {}): any => ({
  triggerSource,
  userName: 'USER',
  request: {
    type: 'customEmailSenderRequestV1',
    code: Buffer.from('ciphertext').toString('base64'),
    userAttributes: { email: 'a@b.com', given_name: 'A', email_verified: 'true', 'custom:tier': 'gold' },
    ...request,
  },
  response: {},
});

const getProcessor = () => resolveEventProcessor(getEventGetRecordsActionProcessor(KEY_ARN), EventActionType.GetRecords);

describe('cognito/customEmailSender getEventGetRecordsActionProcessor', () => {
  beforeEach(() => {
    decryptMock.mockReset();
    decryptMock.mockResolvedValue({ plaintext: Buffer.from('123456', 'utf-8') });
  });

  it('builds one record with the decrypted code, the address and the kind of email', async () => {
    const processor = await getProcessor();

    const [records] = await processor({ eventParams: [buildTriggerEvent('CustomEmailSender_ForgotPassword'), {}] });

    expect(records).toEqual([
      {
        kind: UserDirectoryEmailKind.ResetPassword,
        code: '123456',
        email: 'a@b.com',
        username: 'USER',
        userAttributes: { email: 'a@b.com', givenName: 'A', emailVerified: true },
      },
    ]);
  });

  it('answers NotImplemented for a trigger source that carries no code, without decrypting', async () => {
    const processor = await getProcessor();

    const [, error] = await processor({ eventParams: [buildTriggerEvent('CustomEmailSender_AccountTakeOverNotification'), {}] });

    expect(error?.errorType).toBe(ErrorTypeEnum.NotImplemented);
    expect(decryptMock).not.toHaveBeenCalled();
  });

  it.each([
    ['no code', { code: null }],
    ['no email address', { userAttributes: { name: 'A' } }],
  ])('answers Invalid when the event has %s', async (_label: string, request: Record<string, unknown>) => {
    const processor = await getProcessor();

    const [, error] = await processor({ eventParams: [buildTriggerEvent('CustomEmailSender_ForgotPassword', request), {}] });

    expect(error?.errorType).toBe(ErrorTypeEnum.Invalid);
  });

  it('answers an error when the code cannot be decrypted', async () => {
    decryptMock.mockRejectedValue(new Error('not allowed to use the key'));
    const processor = await getProcessor();

    const [records, error] = await processor({ eventParams: [buildTriggerEvent('CustomEmailSender_ForgotPassword'), {}] });

    expect(records).toBeUndefined();
    expect(error?.errorType).toBe(ErrorTypeEnum.GenericError);
  });
});
