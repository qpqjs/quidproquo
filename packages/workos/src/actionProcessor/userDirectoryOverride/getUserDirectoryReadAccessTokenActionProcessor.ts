import { actionResult, actionResultError, askUserDirectoryReadAccessToken, ErrorTypeEnum, getDateNow } from '@qpqjs/core';

import { decodeAccessToken } from '../../logic/decodeAccessToken';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName } from './utils';

const processReadAccessToken: WorkOsProcessor<typeof askUserDirectoryReadAccessToken> = async ({ ignoreExpiration }, { userDirectory, session }) => {
  const { decodedAccessToken, accessToken } = session;

  if (!decodedAccessToken) {
    const verified = await decodeAccessToken(userDirectory.userDirectoryName, userDirectory.clientId, ignoreExpiration, accessToken);

    return verified ? actionResult(verified) : actionResultError(ErrorTypeEnum.Unauthorized, 'Invalid accessToken');
  }

  const nowInSeconds = Math.floor(new Date(getDateNow()).getTime() / 1000);

  // A route without token auth still puts an UNCHECKED decode of any bearer header on the session, for the logs. A token
  // that is not valid but has not expired (or has no expiry, which decodes to 0) is one of those: it is nobody's identity.
  if (!decodedAccessToken.wasValid && (decodedAccessToken.exp === 0 || decodedAccessToken.exp >= nowInSeconds)) {
    return actionResultError(ErrorTypeEnum.Unauthorized, 'Access token was not verified');
  }

  if (!ignoreExpiration && decodedAccessToken.exp < nowInSeconds) {
    return actionResultError(ErrorTypeEnum.Invalid, 'Access has expired');
  }

  return actionResult(decodedAccessToken);
};

export const getUserDirectoryReadAccessTokenActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryReadAccessToken,
  findUserDirectoryByName,
  processReadAccessToken,
);
