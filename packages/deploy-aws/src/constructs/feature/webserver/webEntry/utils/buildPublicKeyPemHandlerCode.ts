/**
 * The source of the custom resource handler that reads a KMS key's public half as PEM, for a CloudFront public key.
 * It only reads. Delete does nothing and answers success straight away, so it can never hold a stack teardown up;
 * CloudFormation deletes the key and the CloudFront key itself.
 */
export const buildPublicKeyPemHandlerCode = (): string => `const { KMSClient, GetPublicKeyCommand } = require('@aws-sdk/client-kms');

exports.handler = async (event) => {
  if (event.RequestType === 'Delete') {
    return { PhysicalResourceId: event.PhysicalResourceId };
  }

  const keyId = event.ResourceProperties.KeyId;
  const response = await new KMSClient({}).send(new GetPublicKeyCommand({ KeyId: keyId }));
  const base64 = Buffer.from(response.PublicKey).toString('base64');
  const lines = base64.match(/.{1,64}/g).join('\\n');

  return {
    PhysicalResourceId: keyId,
    Data: { PublicKeyPem: '-----BEGIN PUBLIC KEY-----\\n' + lines + '\\n-----END PUBLIC KEY-----\\n' },
  };
};
`;
