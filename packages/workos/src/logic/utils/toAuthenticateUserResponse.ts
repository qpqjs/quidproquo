import { AuthenticateUserChallenge, AuthenticateUserResponse, getQpqIsoDateTimeFromDate } from '@qpqjs/core';

import { WorkOsAuthentication } from '../types';
import { decodeWorkOsAccessTokenUnverified } from './decodeWorkOsAccessTokenUnverified';

/** Turns the tokens WorkOS issued into a finished login. The expiry comes from the access token, as WorkOS does not send it separately. */
export const toAuthenticateUserResponse = ({ access_token, refresh_token }: WorkOsAuthentication): AuthenticateUserResponse => {
  const { exp, iat } = decodeWorkOsAccessTokenUnverified(access_token) ?? {};

  return {
    challenge: AuthenticateUserChallenge.NONE,
    authenticationInfo: {
      accessToken: access_token,
      refreshToken: refresh_token,
      tokenType: 'Bearer',
      expiresAt: exp === undefined ? undefined : getQpqIsoDateTimeFromDate(new Date(exp * 1000)),
      expirationDurationInSeconds: exp === undefined || iat === undefined ? undefined : exp - iat,
    },
  };
};
