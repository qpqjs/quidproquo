import { actionResult, actionResultError, askUserDirectoryDecodeAccessToken } from '@qpqjs/core';

import { decodeAccessToken } from '../../logic/decodeAccessToken';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName } from './utils';

const processDecodeAccessToken: WorkOsProcessor<typeof askUserDirectoryDecodeAccessToken> = async (
  { accessToken, ignoreExpiration },
  { userDirectory },
) => {
  const decodedAccessToken = await decodeAccessToken(userDirectory.userDirectoryName, userDirectory.clientId, ignoreExpiration, accessToken);

  return decodedAccessToken
    ? actionResult(decodedAccessToken)
    : actionResultError(askUserDirectoryDecodeAccessToken.errorType.Unauthorized, 'Invalid access token');
};

export const getUserDirectoryDecodeAccessTokenActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryDecodeAccessToken,
  findUserDirectoryByName,
  processDecodeAccessToken,
);
