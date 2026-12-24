import { generateKeyPairSync } from 'node:crypto';

const buildKeyPair = () =>
  generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

/** The key pair the tests' WorkOS signs with. */
export const workOsTestKeys = buildKeyPair();

/** A key pair WorkOS knows nothing about. */
export const forgedTestKeys = buildKeyPair();
