import jwksClient, { JwksClient } from 'jwks-rsa';

const clientsByClientId = new Map<string, JwksClient>();

/** The signing keys for a WorkOS client id. Kept for the life of the process, because the client caches the keys it has fetched. */
export const getWorkOsJwksClient = (clientId: string): JwksClient => {
  const existing = clientsByClientId.get(clientId);
  if (existing) {
    return existing;
  }

  const client = jwksClient({ jwksUri: `https://api.workos.com/sso/jwks/${encodeURIComponent(clientId)}` });
  clientsByClientId.set(clientId, client);

  return client;
};
