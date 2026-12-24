import { Nullable } from '@qpqjs/core';

import { decode } from 'jsonwebtoken';

import { WorkOsAccessTokenClaims } from '../types';

/**
 * Reads a token's claims WITHOUT checking its signature, so they prove nothing about who sent it. Only for a token
 * that came straight from WorkOS, or for working out which directory should check it.
 */
export const decodeWorkOsAccessTokenUnverified = (accessToken?: string): Nullable<WorkOsAccessTokenClaims> => {
  const claims = accessToken ? decode(accessToken) : null;

  return claims && typeof claims === 'object' ? (claims as WorkOsAccessTokenClaims) : null;
};
