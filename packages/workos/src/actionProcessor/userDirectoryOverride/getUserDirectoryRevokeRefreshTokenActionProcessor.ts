import { actionResult, actionResultError, actionResultErrorFromCaughtError, askUserDirectoryRevokeRefreshToken } from '@qpqjs/core';

import { revokeRefreshToken } from '../../logic/revokeRefreshToken';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName, workOsTransientErrorMap } from './utils';

const processRevokeRefreshToken: WorkOsProcessor<typeof askUserDirectoryRevokeRefreshToken> = async (
  { refreshToken },
  { userDirectory, getApiKey },
) => {
  try {
    await revokeRefreshToken(await getApiKey(), userDirectory.clientId, refreshToken);

    return actionResult(undefined);
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, {
      ...workOsTransientErrorMap(askUserDirectoryRevokeRefreshToken.errorType.LimitExceeded),
      invalid_grant: () =>
        actionResultError(askUserDirectoryRevokeRefreshToken.errorType.Unauthorized, 'Refresh token is invalid or has already been revoked'),
    });
  }
};

export const getUserDirectoryRevokeRefreshTokenActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryRevokeRefreshToken,
  findUserDirectoryByName,
  processRevokeRefreshToken,
);
