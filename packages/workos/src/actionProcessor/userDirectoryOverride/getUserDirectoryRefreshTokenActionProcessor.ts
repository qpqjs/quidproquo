import { actionResult, actionResultError, actionResultErrorFromCaughtError, askUserDirectoryRefreshToken } from '@qpqjs/core';

import { refreshToken as workOsRefreshToken } from '../../logic/refreshToken';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName, workOsTransientErrorMap } from './utils';

const processRefreshToken: WorkOsProcessor<typeof askUserDirectoryRefreshToken> = async ({ refreshToken }, { userDirectory, getApiKey }) => {
  try {
    return actionResult(await workOsRefreshToken(await getApiKey(), userDirectory.clientId, refreshToken));
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, {
      ...workOsTransientErrorMap(askUserDirectoryRefreshToken.errorType.LimitExceeded),
      invalid_grant: () => actionResultError(askUserDirectoryRefreshToken.errorType.Unauthorized, 'Refresh token is invalid or has expired'),
    });
  }
};

export const getUserDirectoryRefreshTokenActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryRefreshToken,
  findUserDirectoryByName,
  processRefreshToken,
);
