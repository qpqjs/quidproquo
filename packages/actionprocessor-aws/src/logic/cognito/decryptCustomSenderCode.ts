import { buildDecrypt } from '@aws-crypto/decrypt-node';
import { KmsKeyringNode } from '@aws-crypto/kms-keyring-node';
import { CommitmentPolicy } from '@aws-crypto/material-management-node';

const { decrypt } = buildDecrypt(CommitmentPolicy.REQUIRE_ENCRYPT_ALLOW_DECRYPT);

/**
 * Decrypts a code the user pool handed to a custom sender lambda. The pool encrypts it with the
 * pool's sender key in the AWS Encryption SDK message format (base64), which a plain KMS decrypt
 * cannot read. The key's region comes from its ARN.
 */
export const decryptCustomSenderCode = async (keyArn: string, encryptedCode: string): Promise<string> => {
  const keyring = new KmsKeyringNode({ keyIds: [keyArn] });

  const { plaintext } = await decrypt(keyring, Buffer.from(encryptedCode, 'base64'));

  return plaintext.toString('utf-8');
};
