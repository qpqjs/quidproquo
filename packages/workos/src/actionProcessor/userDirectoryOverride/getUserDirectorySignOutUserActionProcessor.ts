import { actionResult, actionResultError, actionResultErrorFromCaughtError, askUserDirectorySignOutUser } from '@qpqjs/core';

import { decodeAccessToken } from '../../logic/decodeAccessToken';
import { signOutUser } from '../../logic/signOutUser';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByAccessToken, workOsTransientErrorMap } from './utils';

const processSignOutUser: WorkOsProcessor<typeof askUserDirectorySignOutUser> = async ({ accessToken }, { userDirectory, getApiKey }) => {
  const decodedAccessToken = await decodeAccessToken(userDirectory.userDirectoryName, userDirectory.clientId, false, accessToken);

  if (!decodedAccessToken) {
    return actionResultError(askUserDirectorySignOutUser.errorType.Unauthorized, 'Access token is invalid or has expired');
  }

  try {
    await signOutUser(await getApiKey(), decodedAccessToken.userId);

    return actionResult(undefined);
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, workOsTransientErrorMap(askUserDirectorySignOutUser.errorType.LimitExceeded));
  }
};

export const getUserDirectorySignOutUserActionProcessor = createWorkOsActionProcessor(
  askUserDirectorySignOutUser,
  findUserDirectoryByAccessToken,
  processSignOutUser,
);
