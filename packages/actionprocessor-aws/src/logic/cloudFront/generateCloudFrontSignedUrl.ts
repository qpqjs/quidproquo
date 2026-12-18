import { signWithKey } from '../kms/signWithKey';

/** CloudFront's URL-safe base64: `+` to `-`, `=` to `_`, `/` to `~`. */
const toCloudFrontBase64 = (bytes: Buffer): string => bytes.toString('base64').replace(/\+/g, '-').replace(/=/g, '_').replace(/\//g, '~');

/**
 * Signs a CloudFront URL with a canned policy that expires `expirationMs` from now. The signature is made by `kms:Sign`
 * (RSA, SHA-256) with the KMS key behind `keyAlias`, so the private key never leaves KMS; the link says so with
 * `Hash-Algorithm=SHA256`. The URL may already carry a query string, which the signature covers.
 */
export const generateCloudFrontSignedUrl = async (
  url: string,
  keyPairId: string,
  keyAlias: string,
  region: string,
  expirationMs: number,
): Promise<string> => {
  const expires = Math.floor((Date.now() + expirationMs) / 1000);
  const policy = JSON.stringify({ Statement: [{ Resource: url, Condition: { DateLessThan: { 'AWS:EpochTime': expires } } }] });
  const signature = await signWithKey(keyAlias, Buffer.from(policy, 'utf8'), region);
  const separator = url.includes('?') ? '&' : '?';

  return `${url}${separator}Expires=${expires}&Signature=${toCloudFrontBase64(signature)}&Key-Pair-Id=${keyPairId}&Hash-Algorithm=SHA256`;
};
