import { ACCESS_TOKEN_DISPLAY_NAME_CLAIM, DecodedAccessToken, Nullable } from '@qpqjs/core';

import { decode, verify } from 'jsonwebtoken';

import { getWorkOsJwksClient } from './utils/getWorkOsJwksClient';
import { isWorkOsUserAccessToken } from './utils/isWorkOsUserAccessToken';
import { WorkOsAccessTokenClaims } from './types';

/**
 * Checks a WorkOS access token against the directory's signing keys and answers who it is for, or null for anything
 * that does not hold up. Needs no API key. The username is the WorkOS user id.
 */
export const decodeAccessToken = async (
  userDirectoryName: string,
  clientId: string,
  ignoreExpiration: boolean,
  accessToken?: string,
): Promise<Nullable<DecodedAccessToken>> => {
  if (!accessToken) {
    return null;
  }

  try {
    const signingKey = await getWorkOsJwksClient(clientId).getSigningKey(decode(accessToken, { complete: true })?.header.kid);
    const claims = verify(accessToken, signingKey.getPublicKey(), { algorithms: ['RS256'], ignoreExpiration }) as WorkOsAccessTokenClaims;

    if (!isWorkOsUserAccessToken(claims, clientId)) {
      return null;
    }

    return {
      userId: claims.sub,
      username: claims.sub,
      displayName: claims[ACCESS_TOKEN_DISPLAY_NAME_CLAIM] || claims.sub,
      exp: claims.exp,
      userDirectory: userDirectoryName,
      wasValid: true,
    };
  } catch {
    // Expired, forged, malformed or signed by an unknown key: to the caller they are all just not a valid token.
    return null;
  }
};
