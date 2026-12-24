import { actionResult, actionResultError, askUserDirectorySetAccessToken, ErrorTypeEnum } from '@qpqjs/core';

import { decodeAccessToken } from '../../logic/decodeAccessToken';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName } from './utils';

const processSetAccessToken: WorkOsProcessor<typeof askUserDirectorySetAccessToken> = async ({ accessToken }, { userDirectory, updateSession }) => {
  const decodedAccessToken = await decodeAccessToken(userDirectory.userDirectoryName, userDirectory.clientId, false, accessToken);

  if (!decodedAccessToken) {
    return actionResultError(ErrorTypeEnum.Unauthorized, 'Invalid accessToken');
  }

  updateSession({ decodedAccessToken, accessToken });

  return actionResult(decodedAccessToken);
};

export const getUserDirectorySetAccessTokenActionProcessor = createWorkOsActionProcessor(
  askUserDirectorySetAccessToken,
  findUserDirectoryByName,
  processSetAccessToken,
);
