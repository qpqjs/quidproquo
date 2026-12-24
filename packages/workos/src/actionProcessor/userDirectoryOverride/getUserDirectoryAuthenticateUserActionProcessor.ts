import { actionResult, actionResultError, actionResultErrorFromCaughtError, askUserDirectoryAuthenticateUserBase, ErrorTypeEnum } from '@qpqjs/core';

import { authenticateUser } from '../../logic/authenticateUser';
import { WorkOsProcessor } from './types';
import { createWorkOsActionProcessor, findUserDirectoryByName, workOsTransientErrorMap } from './utils';

const notSupported = () =>
  actionResultError(ErrorTypeEnum.NotImplemented, 'This account needs another step to sign in, and that is not supported yet');

const incorrectLogin = () => actionResultError(askUserDirectoryAuthenticateUserBase.errorType.UserNotFound, 'Incorrect username or password');

const processAuthenticateUser: WorkOsProcessor<typeof askUserDirectoryAuthenticateUserBase> = async (
  { authenticateUserRequest },
  { userDirectory, getApiKey },
) => {
  if (authenticateUserRequest.isCustom) {
    return actionResultError(ErrorTypeEnum.NotImplemented, 'Custom sign in is not supported by WorkOS');
  }

  try {
    const authResponse = await authenticateUser(
      await getApiKey(),
      userDirectory.clientId,
      authenticateUserRequest.email,
      authenticateUserRequest.password,
    );

    return actionResult(authResponse);
  } catch (error: unknown) {
    return actionResultErrorFromCaughtError(error, {
      ...workOsTransientErrorMap(),
      // One answer for a wrong password and an unknown user, so a caller cannot find out who has an account.
      invalid_credentials: incorrectLogin,
      WorkOsHttp404: incorrectLogin,
      mfa_challenge: notSupported,
      mfa_enrollment: notSupported,
      email_verification_required: notSupported,
      organization_selection_required: notSupported,
      sso_required: notSupported,
    });
  }
};

export const getUserDirectoryAuthenticateUserActionProcessor = createWorkOsActionProcessor(
  askUserDirectoryAuthenticateUserBase,
  findUserDirectoryByName,
  processAuthenticateUser,
);
