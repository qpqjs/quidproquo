import { actionResult, actionResultError, actionResultErrorFromCaughtError, askUserDirectoryChangePassword } from '@qpqjs/core';

import { changePassword } from '../../logic/changePassword';
import { decodeAccessToken } from '../../logic/decodeAccessToken';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByAccessToken, weakPasswordErrorMap, workOsTransientErrorMap } from './utils';

const { errorType } = askUserDirectoryChangePassword;

const incorrectPassword = () => actionResultError(errorType.IncorrectPassword, 'Current password is incorrect');

const processChangePassword: WorkOsProcessor<typeof askUserDirectoryChangePassword> = async (
  { oldPassword, newPassword, accessToken },
  { userDirectory, getApiKey },
) => {
  const { userDirectoryName, clientId } = userDirectory;
  const decodedAccessToken = await decodeAccessToken(userDirectoryName, clientId, false, accessToken);

  if (!decodedAccessToken) {
    return incorrectPassword();
  }

  try {
    await changePassword(await getApiKey(), clientId, decodedAccessToken.userId, accessToken, oldPassword, newPassword);

    return actionResult(undefined);
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, {
      ...workOsTransientErrorMap(errorType.LimitExceeded),
      ...weakPasswordErrorMap(errorType.InvalidNewPassword),
      invalid_credentials: incorrectPassword,
    });
  }
};

export const getUserDirectoryChangePasswordActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryChangePassword,
  findUserDirectoryByAccessToken,
  processChangePassword,
);
