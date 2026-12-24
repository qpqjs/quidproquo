import { actionResult, actionResultError, actionResultErrorFromCaughtError, askUserDirectoryConfirmForgotPassword } from '@qpqjs/core';

import { confirmForgotPassword } from '../../logic/confirmForgotPassword';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName, weakPasswordErrorMap, workOsTransientErrorMap } from './utils';

const { errorType } = askUserDirectoryConfirmForgotPassword;

const expiredLink = () => actionResultError(errorType.ExpiredCode, 'The reset link is invalid or has expired');

const processConfirmForgotPassword: WorkOsProcessor<typeof askUserDirectoryConfirmForgotPassword> = async (
  { code, password },
  { userDirectory, getApiKey },
) => {
  try {
    // The username is not needed: the token in a WorkOS reset link says whose password it is for.
    return actionResult(await confirmForgotPassword(await getApiKey(), userDirectory.clientId, code, password));
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, {
      ...workOsTransientErrorMap(errorType.LimitExceeded),
      ...weakPasswordErrorMap(errorType.InvalidNewPassword),
      WorkOsHttp400: expiredLink,
      WorkOsHttp404: expiredLink,
    });
  }
};

export const getUserDirectoryConfirmForgotPasswordActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryConfirmForgotPassword,
  findUserDirectoryByName,
  processConfirmForgotPassword,
);
