import { AuthenticateUserResponse } from '@qpqjs/core';

import { requestWorkOsAuthentication } from './utils/requestWorkOsAuthentication';
import { toAuthenticateUserResponse } from './utils/toAuthenticateUserResponse';

/** Swaps a refresh token for new tokens. */
export const refreshToken = async (apiKey: string, clientId: string, refreshToken: string): Promise<AuthenticateUserResponse> =>
  toAuthenticateUserResponse(await requestWorkOsAuthentication(apiKey, clientId, 'refresh_token', { refresh_token: refreshToken }));
